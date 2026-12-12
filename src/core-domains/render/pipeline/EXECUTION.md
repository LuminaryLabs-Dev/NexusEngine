# Executing a frame

Install the Camera execution domain and call `buildCameraFrame(n, {time, reset})`
from Camera. Time is in seconds. Each result contains column-major matrices
for a clip depth of minus one to one. Two active stereo views share a lens
with off-axis convergence. Supply an aspect ratio for each eye's viewport.
History is caller provided. Reset suppresses history for the current frame.

`renderMeshResource.prepareUpload` converts validated positions to finite
float32 and picks the narrowest supported unsigned element type. Upload the
returned typed arrays. The index format describes the element type.

Install Render Lighting after Material. Pass the registered parameter set
containing a linear RGBA baseColor, lights, world-space position and normal
to `renderLightBinding.evaluate`. Hex colors are sRGB. Shadow visibility is
a multiplier from zero to one supplied by the caller. Area lights use four
samples and the cross product of halfU and halfV as the emitting normal.
The CPU evaluator does not allocate textures or perform a GPU shadow pass.

Install Render Pipeline after Render Contracts. Call `renderGraph.compile`
with attachments and passes. Declare all writes including both endpoints of
each resolve in pass.metadata.resolves. Use explicit dependencies for order.
The existing layer graph owns dependency, transparency and read validation.
Color formats are rgba8, rgba16f, rgba32f or srgb8-alpha8. Backend support
must be established separately.

`executeRenderGraph(graph, backend, externalInputs)` validates before calling
allocate(descriptor), draw(pass, state, reads, targets), resolve(from, to)
and release(handle). Methods can be asynchronous. External inputs are a Map
of borrowed handles. The result is the array of draw return values. Capture
output before returning from the last pass. Internally allocated handles are
released in reverse order even if drawing or cleanup fails.
