"""Validates a variable font built by Ductus against OTS, fontTools and HarfBuzz.

    uv run --with fonttools --with opentype-sanitizer --with uharfbuzz python -I check/validate.py font.ttf [sidecar.json]

OTS is what Chrome runs on every webfont: it must pass and keep the variation tables. fontTools
must decompile every table. With a sidecar, the font instanced at each master, and at each
glyph's braces, must reproduce its points and advance exactly; random interior locations, and
locations near the braces, must match fontTools' own interpolation of each glyph's masters
within one unit; there every glyph's advance from gvar's phantom points must agree with HVAR's
within one unit; and the sidecar's models must match fontTools.varLib.models.VariationModel
exactly. Where the sidecar kerns, GPOS must hold its kern feature under DFLT and latn, and GDEF
be version 1.3 where it varies; every first glyph of a class against every second glyph, and
against glyphs in no class, must kern exactly as the sidecar says at each master, and within
one unit of fontTools' interpolation of its values at the interior locations; and HarfBuzz,
shaping a pair from each kerned pair of classes (a sample of 300 where there are more) with
kern on and off, must move the first
glyph's advance by the same amount there.
"""

import json, os, random, sys, tempfile
import ots
import uharfbuzz as hb
from fontTools.misc.roundTools import otRound
from fontTools.misc.vector import Vector
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.varLib.models import VariationModel, normalizeValue, piecewiseLinearMap
from fontTools.varLib.varStore import VarStoreInstancer

VARIATION = {"fvar", "gvar", "HVAR", "STAT", "avar"}
failures = []


def fail(msg):
    failures.append(msg)
    print("FAIL", msg)


path = sys.argv[1]
sidecar = json.load(open(sys.argv[2])) if len(sys.argv) > 2 else None
tmp = tempfile.mkdtemp()

# OTS
out = os.path.join(tmp, "ots.ttf")
r = ots.sanitize(path, out, capture_output=True, text=True)
msg = (r.stdout + r.stderr).strip()
if r.returncode != 0:
    fail(f"OTS rejected the font: {msg}")
else:
    kept = set(TTFont(out).keys()) - {"GlyphOrder"}
    lost = (set(TTFont(path).keys()) - {"GlyphOrder"}) - kept
    print("OTS ok" + (f" ({msg})" if msg else ""), "kept:", " ".join(sorted(kept)))
    if lost:
        fail(f"OTS dropped {sorted(lost)}")

# fontTools: every table decompiles, the XML dump runs
font = TTFont(path)
for tag in font.keys():
    if tag != "GlyphOrder":
        font[tag]
font.saveXML(os.path.join(tmp, "dump.ttx"))
print("fontTools ok:", len(font.getGlyphOrder()), "glyphs,", " ".join(sorted(set(font.keys()) - {"GlyphOrder"})))

if sidecar:
    axes = font["fvar"].axes
    avar = font["avar"].segments if "avar" in font else {}

    def user(normal):
        loc = {}
        for a in axes:
            v = normal.get(a.axisTag, 0)
            if a.axisTag in avar:  # invert the avar map
                inv = {t: f for f, t in avar[a.axisTag].items()}
                v = piecewiseLinearMap(v, inv)
            loc[a.axisTag] = a.defaultValue + v * ((a.maxValue - a.defaultValue) if v > 0 else (a.defaultValue - a.minValue))
        return loc

    def points(f, name):
        g = f["glyf"][name]
        coords = [] if g.numberOfContours == 0 else [c for p in g.getCoordinates(f["glyf"])[0] for c in p]
        return coords, f["hmtx"][name][0]

    names = list(sidecar["glyphs"])
    kerning = sidecar.get("kerning")
    if kerning:
        gpos = font["GPOS"].table if "GPOS" in font else None
        if gpos is None:
            fail("the sidecar kerns and the font has no GPOS")
        else:
            scripts = sorted(r.ScriptTag for r in gpos.ScriptList.ScriptRecord)
            features = sorted(r.FeatureTag for r in gpos.FeatureList.FeatureRecord)
            if scripts != ["DFLT", "latn"] or features != ["kern"]:
                fail(f"GPOS has scripts {scripts} and features {features}")
            look = gpos.LookupList.Lookup
            print(f"GPOS: {len(look)} lookup(s) of type {sorted({l.LookupType for l in look})}, {sum(l.SubTableCount for l in look)} subtable(s);",
                  f"GDEF version {hex(font['GDEF'].table.Version)}" if "GDEF" in font else "no GDEF")
            if "GDEF" in font and font["GDEF"].table.Version != 0x00010003:
                fail("GDEF is not version 1.3")
        lclass = {g: c for c, gs in enumerate(kerning["left"]) for g in gs}
        rclass = {g: c for c, gs in enumerate(kerning["right"]) for g in gs}
        kvalues = {(p["left"], p["right"]): [otRound(v) for v in p["values"]] for p in kerning["pairs"]}
        firsts = sorted(lclass)
        seconds = sorted(rclass) + [n for n in font.getGlyphOrder() if n not in rclass][:4]

    def kern_reader(f):
        """(first, second) -> XAdvance, as a static font's kern lookups apply it."""
        tables = []
        g = f["GPOS"].table if "GPOS" in f else None
        for fr in (g.FeatureList.FeatureRecord if g else []):
            if fr.FeatureTag != "kern":
                continue
            for li in fr.Feature.LookupListIndex:
                for st in g.LookupList.Lookup[li].SubTable:
                    st = getattr(st, "ExtSubTable", st)
                    m = [[getattr(r.Value1, "XAdvance", 0) or 0 for r in c1.Class2Record] for c1 in st.Class1Record]
                    tables.append((set(st.Coverage.glyphs), st.ClassDef1.classDefs, st.ClassDef2.classDefs, m))

        def kern(a, b):
            for cov, cd1, cd2, m in tables:
                if a in cov:
                    return m[cd1.get(a, 0)][cd2.get(b, 0)]
            return 0
        return kern

    def kern_worst(f, want):
        """The largest difference between a static font's kerning and `want` (class pair -> value)."""
        kern = kern_reader(f)
        return max(abs(kern(a, b) - want.get((lclass[a], rclass.get(b)), 0)) for a in firsts for b in seconds)

    kworst = 0
    worst = 0
    for i, normal in enumerate(sidecar["masters"]):
        inst = instantiateVariableFont(TTFont(path), user(normal), inplace=False)
        if kerning:
            kw = kern_worst(inst, {k: v[i] for k, v in kvalues.items()})
            kworst = max(kworst, kw)
            if kw:
                fail(f"master {normal}: kerning differs by up to {kw}")
        for name in names:
            want = sidecar["glyphs"][name][i]
            coords, adv = points(inst, name)
            if coords != want["coords"] or adv != want["advance"]:
                diff = max([abs(a - b) for a, b in zip(coords, want["coords"])] + [abs(adv - want["advance"])])
                worst = max(worst, diff)
                fail(f"master {normal}: glyph {name} differs by up to {diff}")
    print(f"masters: {len(sidecar['masters'])} instanced, exact" if worst == 0 else f"masters: worst {worst}")
    if kerning:
        print(f"kerning: {len(kvalues)} class pairs, {len(firsts)} first glyphs against {len(seconds)} second glyphs at every master,",
              "exact" if kworst == 0 else f"worst {kworst}")

    # Braces: each location instanced once, every glyph with a brace there reproduced exactly. A letter that changes its form
    # has masters at places that are no quarter of an axis, where its deltas meet in fractions: there it keeps the half unit
    # its last delta was rounded by, and the fourteen bits a place is written in.
    braces = sidecar.get("braces", {})
    slack = {name: 0.52 if any(v * 4 % 1 for b in bs for v in b["location"].values()) else 0 for name, bs in braces.items()}
    at = {}
    for name, bs in braces.items():
        for b in bs:
            at.setdefault(json.dumps(b["location"], sort_keys=True), []).append((name, b))
    worst = 0
    for key, glyphs in at.items():
        inst = instantiateVariableFont(TTFont(path), user(json.loads(key)), inplace=False)
        for name, b in glyphs:
            coords, adv = points(inst, name)
            diff = max([abs(x - y) for x, y in zip(coords, b["coords"])] + [abs(adv - b["advance"])])
            if diff > slack[name] or len(coords) != len(b["coords"]):
                worst = max(worst, diff)
                fail(f"brace {b['location']}: glyph {name} differs by up to {diff}")
    if braces:
        n = sum(len(bs) for bs in braces.values())
        print(f"braces: {n} across {len(braces)} glyphs (layers and composites) at {len(at)} locations instanced, exact" + (f", within half a unit in {sum(1 for v in slack.values() if v)} letters that change their form" if any(slack.values()) else "") if worst == 0 else f"braces: worst {worst}")

    # Each glyph's points on its own model, the font's masters then its braces; its advance on the font's.
    order = [a.axisTag for a in axes]
    shared = [{k: v for k, v in m.items()} for m in sidecar["masters"]]
    models = {}

    def model(locations):
        key = json.dumps(locations)
        if key not in models:
            models[key] = VariationModel(locations, axisOrder=order)
        return models[key]

    def interpolate(name, loc):
        bs = braces.get(name, [])
        points = [Vector(m["coords"]) for m in sidecar["glyphs"][name]] + [Vector(b["coords"]) for b in bs]
        advance = model(shared).interpolateFromMasters(loc, [m["advance"] for m in sidecar["glyphs"][name]])
        return list(model(shared + [b["location"] for b in bs]).interpolateFromMasters(loc, points)) + [advance]

    hvar = font["HVAR"].table.VarStore if "HVAR" in font else None
    gids = {n: i for i, n in enumerate(font.getGlyphOrder())}
    rng = random.Random(7)
    worst = 0
    drift = 0
    samples = []
    for _ in range(12):
        normal = {a.axisTag: rng.choice([rng.uniform(-1, 1), 0]) for a in axes}
        samples.append(normal)
    # Near the braces: a brace's location, each of its axes moved a little.
    near = [b["location"] for bs in braces.values() for b in bs]
    for _ in range(12 if near else 0):
        b = rng.choice(near)
        samples.append({t: max(-1, min(1, v + rng.uniform(-0.25, 0.25))) for t, v in b.items()})
    kworst = 0
    for normal in samples:
        for a in axes:
            if a.minValue == a.defaultValue:
                normal[a.axisTag] = abs(normal.get(a.axisTag, 0))
        inst = instantiateVariableFont(TTFont(path), user(normal), inplace=False)
        loc = {a.axisTag: normalizeValue(user(normal)[a.axisTag], (a.minValue, a.defaultValue, a.maxValue)) for a in axes}
        if kerning:
            want = {k: model(shared).interpolateFromMasters(loc, v) for k, v in kvalues.items()}
            kworst = max(kworst, kern_worst(inst, want))
        advances = VarStoreInstancer(hvar, axes, loc) if hvar else None
        for name in names:
            want = interpolate(name, loc)
            coords, adv = points(inst, name)
            got = coords + [adv]
            worst = max([worst] + [abs(x - y) for x, y in zip(got, want)])
            if advances is not None:
                drift = max(drift, abs(adv - (font["hmtx"][name][0] + advances[gids[name]])))
    print(f"interior: {len(samples)} locations, {len(samples) - 12} near braces, worst {worst:.3f} units; gvar's advances against HVAR's, worst {drift:.3f}")
    if kerning:
        print(f"kerning: {len(samples)} interior locations, worst {kworst:.3f} units from fontTools' interpolation")
        if kworst > 1:
            fail(f"interior kerning off by {kworst}")
    if worst > 1:
        fail(f"interior interpolation off by {worst}")
    if drift > 1:
        fail(f"gvar's phantom points and HVAR disagree by {drift}")

    # HarfBuzz: a pair from each kerned pair of classes (at most 300), shaped with kern on and off.
    if kerning:
        hbfont = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
        char = {}
        for u, name in sorted(font.getBestCmap().items()):
            char.setdefault(name, chr(u))
        reps = {}
        for (l, r), v in kvalues.items():
            a = next((g for g in kerning["left"][l] if g in char), None)
            b = next((g for g in kerning["right"][r] if g in char), None)
            if a and b:
                reps[(l, r)] = (char[a] + char[b], v)

        def shaped(text, on):
            buf = hb.Buffer()
            buf.add_str(text)
            buf.guess_segment_properties()
            # A ligature, or a letter swapped along an axis, would take the pair away before it is kerned.
            hb.shape(hbfont, buf, {"kern": on, "liga": False})
            return buf.glyph_positions[0].x_advance

        # At most 300 pairs, the same ones every run.
        if len(reps) > 300:
            reps = dict(random.Random(11).sample(sorted(reps.items()), 300))
        hworst = 0
        places = [(m, lambda v, i=i: v[i]) for i, m in enumerate(sidecar["masters"])]
        places += [(n, lambda v, n=n: model(shared).interpolateFromMasters(n, v)) for n in samples]
        for normal, at in places:
            hbfont.set_variations(user(normal))
            for text, v in reps.values():
                hworst = max(hworst, abs(shaped(text, True) - shaped(text, False) - at(v)))
        print(f"HarfBuzz: {len(reps)} pairs shaped at {len(places)} locations, kern applied, worst {hworst:.3f} units")
        if hworst > 1:
            fail(f"HarfBuzz's kerning is off by {hworst}")

    # GSUB: scripts, sorted features, SingleSubst / LigatureSubst subtables, and HarfBuzz shaping across variation coordinates.
    features = sidecar.get("features") or []
    if features:
        gsub = font["GSUB"].table if "GSUB" in font else None
        if gsub is None:
            fail("the sidecar declares features and the font has no GSUB")
        else:
            scripts = sorted(r.ScriptTag for r in gsub.ScriptList.ScriptRecord)
            ftags = [r.FeatureTag for r in gsub.FeatureList.FeatureRecord]
            want_tags = sorted(f["tag"] for f in features)
            if scripts != ["DFLT", "latn"]:
                fail(f"GSUB has scripts {scripts}, expected ['DFLT', 'latn']")
            if ftags != want_tags:
                fail(f"GSUB has features {ftags}, expected sorted {want_tags}")
            look = gsub.LookupList.Lookup
            sub_types = sorted({(l.LookupType, getattr(st, "ExtSubTable", st).__class__.__name__) for l in look for st in l.SubTable})
            print(f"GSUB: {len(ftags)} feature(s) ({' '.join(ftags)}), {len(look)} lookup(s), subtables {sub_types}")

        hb_sub_font = hb.Font(hb.Face(hb.Blob.from_file_path(path)))
        gorder = font.getGlyphOrder()
        char_of = {}
        for u, name in sorted(font.getBestCmap().items()):
            char_of.setdefault(name, chr(u))

        def hb_glyphs(text, feat_args):
            buf = hb.Buffer()
            buf.add_str(text)
            buf.guess_segment_properties()
            hb.shape(hb_sub_font, buf, feat_args)
            return [(gorder[info.codepoint], pos.x_advance) for info, pos in zip(buf.glyph_infos, buf.glyph_positions)]

        sub_places = [(i, m, lambda g, i=i: sidecar["glyphs"][g][i]["advance"]) for i, m in enumerate(sidecar["masters"])]
        sub_places += [(None, n, lambda g, n=n: model(shared).interpolateFromMasters(n, [m["advance"] for m in sidecar["glyphs"][g]])) for n in samples]
        all_off = {f["tag"]: False for f in features}
        gsub_checks = 0
        gsub_worst_adv = 0.0
        for _, normal, adv_of in sub_places:
            hb_sub_font.set_variations(user(normal))
            for feat in features:
                tag = feat["tag"]
                on = {**all_off, tag: True}
                for src_g, dst_g in (feat.get("single") or {}).items():
                    if src_g not in char_of:
                        continue
                    ch = char_of[src_g]
                    off_res = hb_glyphs(ch, all_off)
                    on_res = hb_glyphs(ch, on)
                    gsub_checks += 1
                    if [g for g, _ in off_res] != [src_g]:
                        fail(f"GSUB {tag} OFF at {normal}: {src_g} shaped to {off_res}")
                    want_g = dst_g
                    if [g for g, _ in on_res] != [want_g]:
                        fail(f"GSUB {tag} ON at {normal}: {src_g} shaped to {on_res}, expected {want_g}")
                    else:
                        gsub_worst_adv = max(gsub_worst_adv, abs(on_res[0][1] - adv_of(want_g)))
                for comps, lig_g in feat.get("ligatures") or []:
                    if not all(c in char_of for c in comps):
                        continue
                    txt = "".join(char_of[c] for c in comps)
                    off_res = hb_glyphs(txt, all_off)
                    on_res = hb_glyphs(txt, on)
                    gsub_checks += 1
                    if [g for g, _ in off_res] != list(comps):
                        fail(f"GSUB {tag} OFF at {normal}: {comps} shaped to {off_res}")
                    if [g for g, _ in on_res] != [lig_g]:
                        fail(f"GSUB {tag} ON at {normal}: {comps} shaped to {on_res}, expected {lig_g}")
                    else:
                        gsub_worst_adv = max(gsub_worst_adv, abs(on_res[0][1] - adv_of(lig_g)))
        print(f"HarfBuzz GSUB: {gsub_checks} rule checks across {len(sub_places)} locations, worst advance diff {gsub_worst_adv:.3f} units")
        if gsub_worst_adv > 1:
            fail(f"GSUB substituted glyph advance off by {gsub_worst_adv}")

    for k, m in enumerate(sidecar.get("models", [])):
        ref = VariationModel(m["locations"], axisOrder=m.get("axisOrder", ["wght", "ROND", "a", "b", "c"]))
        ours = [{a: tuple(v) for a, v in s.items()} for s in m["supports"]]
        theirs = [dict(s) for s in ref.supports]
        values = [[i * 7 + 3, (i * i) % 11 - 4.5] for i in range(len(m["locations"]))]
        deltas = [list(d) for d in ref.getDeltas([Vector(v) for v in values], round=lambda v: v.__class__([otRound(x) for x in v]))]
        same = ours == theirs and deltas == m["deltas"]
        print(f"model {k}: {len(theirs)} supports", "match fontTools" if same else "DIFFER")
        if not same:
            fail(f"model {k} differs: ours {ours} deltas {m['deltas']} / fontTools {theirs} deltas {deltas}")

print("PASS" if not failures else f"{len(failures)} failure(s)")
sys.exit(1 if failures else 0)
