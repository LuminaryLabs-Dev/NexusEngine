// Signed volume is diagnostic only for closed, consistently wound surfaces.
// Use a mesh-local origin to avoid loss of precision on translated geometry.
export function signedMeshVolume({ vertices, faces }) {
  if (!faces.length) return 0;
  const origin = vertices[0].position;
  const local = new Map(
    vertices.map((v) => [v.id, v.position.map((x, k) => x - origin[k])]),
  );
  let sum = 0,
    compensation = 0;
  for (const face of faces) {
    const ids = face.vertices;
    const [x, y, z] = local.get(ids[0]);
    for (let j = 2; j < ids.length; j++) {
      const [a, b, c] = local.get(ids[j - 1]),
        [d, e, f] = local.get(ids[j]);
      const term =
        x * (b * f - c * e) - y * (a * f - c * d) + z * (a * e - b * d);
      const corrected = term - compensation,
        next = sum + corrected;
      compensation = next - sum - corrected;
      sum = next;
    }
  }
  return sum / 6;
}
