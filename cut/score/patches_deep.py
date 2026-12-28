"""Surge XT programs for Deep, all authored on the empty Init Saw template."""
from kit import PATCHES
from setloom.surge_patch import SurgePatch


def make(name, controls, routes=(), curves=(), raw=(), comment="", tables=None):
    PATCHES.mkdir(exist_ok=True)
    p = SurgePatch.from_params({"polyphony_limit": 24.0, "a_filter_2_type": "Off", "a_velocity_vca_gain": -14.0,
                                "a_pitch_bend_up_range": 2, "a_pitch_bend_down_range": 2, **controls})
    if tables:
        p.wavetable_oscillator(*tables[0], **tables[1])
    for k, v in raw:
        p.set(k, v)
    for i, c in enumerate(curves, 1):
        p.draw_lfo(i, c)
    for target, source, depth in routes:
        p.modulate("a_" + target, source, depth)
    p.save(PATCHES / f"{name}.fxp", category="Cut", author="Cut", comment=comment)


def build():
    # The turning figure. A struck FM body heard through a resonant ladder that closes behind it.
    make("Eel", {
        "a_osc_1_type": "FM2", "a_osc_1_retrigger": True, "a_osc_1_volume": -3.0,
        "a_osc_2_mute": False, "a_osc_2_shape": -100.0, "a_osc_2_width_1": 38.0, "a_osc_2_retrigger": True, "a_osc_2_volume": -13.0,
        "a_noise_mute": False, "a_noise_volume": -30.0, "a_noise_color": -20.0,
        "a_filter_1_type": "LP Vintage Ladder", "a_filter_1_cutoff": 300.0, "a_filter_1_resonance": 44.0,
        "a_filter_1_keytrack": 30.0,
        "a_waveshaper_type": "Soft", "a_waveshaper_drive": 5.0, "a_highpass": 120.0,
        "a_amp_eg_attack": "2.5 ms", "a_amp_eg_decay": "240 ms", "a_amp_eg_sustain": 0.0, "a_amp_eg_release": "170 ms",
    }, routes=[
        ("filter1_cutoff", "lfo1", 26), ("filter1_cutoff", "velocity", 11), ("filter1_cutoff", "modwheel", 22),
        ("osc1_param0", "lfo2", 0.16), ("osc1_param0", "velocity", 0.10), ("osc1_param2", "modwheel", 0.11),
        ("osc1_pitch", "lfo2", 0.35), ("env1_decay", "expression", 1.1),
    ], curves=[
        [(0, -0.2), (0.006, 1), (0.03, 0.62), (0.085, 0.22), (0.2, -0.05), (0.5, -0.25)],
        [(0, 1), (0.012, 0.5), (0.05, 0.12), (0.2, 0)],
    ], raw=[("a_osc1_param0", 0.06), ("a_osc1_param1", 1), ("a_osc1_param2", 0.02), ("a_osc1_param3", 3)],
        comment="CC1 opens the ladder, CC11 lengthens the body")

    # Two hulls almost in tune. CC1 is the distance between them, so CC1 = 0 stops the beating.
    make("Hull", {
        "a_osc_1_shape": 0.0, "a_osc_1_retrigger": True, "a_osc_1_volume": -3.0,
        "a_osc_2_mute": False, "a_osc_2_shape": 0.0, "a_osc_2_retrigger": True, "a_osc_2_volume": -3.0,
        "a_osc_3_mute": False, "a_osc_3_type": "Sine", "a_osc_3_retrigger": True, "a_osc_3_volume": -8.0,
        "a_filter_1_type": "LP 24 dB", "a_filter_1_cutoff": 260.0, "a_filter_1_resonance": 22.0,
        "a_waveshaper_type": "Soft", "a_waveshaper_drive": 3.0, "a_highpass": 95.0,
        "a_amp_eg_attack": "1.2 s", "a_amp_eg_decay": "2.0 s", "a_amp_eg_sustain": 100.0, "a_amp_eg_release": "1.4 s",
    }, routes=[("osc2_pitch", "modwheel", 0.50), ("filter1_cutoff", "expression", 30), ("filter1_cutoff", "lfo1", 5)],
        curves=[[(0, -1), (1.7, 0.6), (3.1, -0.3), (4.6, 0.8), (6.5, -0.6), (9, 0.2)]],
        comment="CC1 beating rate, CC11 cutoff")

    # The new ground of bar 10.
    make("Ground", {
        "a_osc_1_type": "Sine", "a_osc_1_retrigger": True, "a_osc_1_volume": 0.0,
        "a_osc_2_mute": False, "a_osc_2_shape": -100.0, "a_osc_2_width_1": 50.0, "a_osc_2_retrigger": True, "a_osc_2_volume": -17.0,
        "a_filter_1_type": "LP 24 dB", "a_filter_1_cutoff": 150.0, "a_filter_1_resonance": 5.0,
        "a_waveshaper_type": "Asymmetric", "a_waveshaper_drive": 5.0,
        "a_amp_eg_attack": "40 ms", "a_amp_eg_decay": "1.0 s", "a_amp_eg_sustain": 100.0, "a_amp_eg_release": "500 ms",
    }, comment="Sub sine with a little reed")

    # The ceiling of the larger room: a cluster so filtered that it reads as air with a pitch.
    make("Vault", {
        "a_osc_1_shape": 0.0, "a_osc_1_unison_voices": 4, "a_osc_1_unison_detune": 14.0, "a_osc_1_volume": -4.0,
        "a_osc_2_mute": False, "a_osc_2_shape": -60.0, "a_osc_2_width_1": 30.0, "a_osc_2_unison_voices": 3, "a_osc_2_unison_detune": 19.0,
        "a_osc_2_volume": -7.0, "a_osc_drift": 12.0,
        "a_noise_mute": False, "a_noise_volume": -22.0, "a_noise_color": 0.0,
        "a_filter_configuration": "Wide",
        "a_filter_1_type": "BP 12 dB", "a_filter_1_cutoff": 520.0, "a_filter_1_resonance": 24.0,
        "a_filter_2_type": "BP 12 dB", "a_filter_2_cutoff": 760.0, "a_filter_2_resonance": 20.0,
        "a_waveshaper_type": "Soft", "a_waveshaper_drive": 2.0, "a_highpass": 180.0, "a_width": 100.0,
        "a_amp_eg_attack": "60 ms", "a_amp_eg_decay": "2.5 s", "a_amp_eg_sustain": 60.0, "a_amp_eg_release": "2.2 s",
    }, routes=[("filter1_cutoff", "expression", 24), ("filter2_cutoff", "expression", 24),
               ("filter1_cutoff", "lfo1", 6), ("filter2_cutoff", "lfo1", -6)],
        curves=[[(0, -0.5), (0.9, 0.7), (2.0, -0.4), (3.3, 0.5), (5.0, -0.6)]], comment="CC11 opens both filters")


if __name__ == "__main__":
    build()
