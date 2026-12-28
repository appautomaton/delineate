// The little of WebGL2 that Cabinet needs: programs, meshes in one vertex format, and textures from drawings.

export type Uniforms = Record<string, WebGLUniformLocation | null>;
export type Program = { program: WebGLProgram; at: Uniforms };

/** Starts a program compiling and does not wait for it: a page can start them all and ask later. */
export function begin(gl: WebGL2RenderingContext, vertex: string, fragment: string): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return program;
}

/** Takes up a program once it is ready, with the place of every uniform it uses. */
export function finish(gl: WebGL2RenderingContext, program: WebGLProgram): Program {
  if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) {
    const logs = gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s));
    throw new Error([gl.getProgramInfoLog(program), ...logs].filter(Boolean).join("\n"));
  }
  const at: Uniforms = {};
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) ?? 0;
  for (let k = 0; k < count; k++) {
    const name = gl.getActiveUniform(program, k)!.name.replace("[0]", "");
    at[name] = gl.getUniformLocation(program, name);
  }
  return { program, at };
}

export type Mesh = { array: WebGLVertexArrayObject; count: number; instances: WebGLBuffer | null };

// A vertex: where it is, which way it faces, and four numbers of its own (usually u, v, part, and one to spare).
export const FLOATS = 10;

/** Loads a mesh. `each` gives the sizes of the attributes that change once an instance, from location 3 on. */
export function load(gl: WebGL2RenderingContext, vertices: Float32Array, indices: Uint32Array, each: number[] = []): Mesh {
  const array = gl.createVertexArray();
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
  const lay = (sizes: number[], first: number, divisor: number) => {
    const stride = sizes.reduce((a, b) => a + b, 0) * 4;
    let offset = 0;
    sizes.forEach((size, k) => {
      gl.enableVertexAttribArray(first + k);
      gl.vertexAttribPointer(first + k, size, gl.FLOAT, false, stride, offset);
      gl.vertexAttribDivisor(first + k, divisor);
      offset += size * 4;
    });
  };
  lay([3, 3, 4], 0, 0);
  let instances: WebGLBuffer | null = null;
  if (each.length) {
    instances = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, instances);
    lay(each, 3, 1);
  }
  gl.bindVertexArray(null);
  return { array, count: indices.length, instances };
}

/** A drawing as a texture, sharp at a slant and from afar. Its first row is at v 0, so v runs down it. */
export function texture(gl: WebGL2RenderingContext, image: TexImageSource, wrap: number = gl.REPEAT): WebGLTexture {
  const made = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, made);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, image);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(gl.TEXTURE_2D, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return made;
}
