// Compile with the Render Kit source, runtime header directory and OpenXR SDK headers.
#include "nexus_openxr_host.h"
#include <assert.h>
#include <stdint.h>
#include <string.h>

static int fault, state[3];
static XrResult XRAPI_CALL take(XrSwapchain sc, const XrSwapchainImageAcquireInfo *info, uint32_t *index) {
    uintptr_t eye = (uintptr_t)sc;
    assert(!state[eye] && info->type == XR_TYPE_SWAPCHAIN_IMAGE_ACQUIRE_INFO);
    if (eye == 2 && fault == 1) return XR_ERROR_RUNTIME_FAILURE;
    state[eye] = 1;
    *index = 0;
    return XR_SUCCESS;
}
static XrResult XRAPI_CALL ready(XrSwapchain sc, const XrSwapchainImageWaitInfo *info) {
    uintptr_t eye = (uintptr_t)sc;
    assert(state[eye] == 1 && info->timeout == XR_INFINITE_DURATION);
    if (eye == 2 && fault == 2) return XR_ERROR_RUNTIME_FAILURE;
    if (eye == 2 && fault == 3) return XR_TIMEOUT_EXPIRED;
    state[eye] = 2;
    return XR_SUCCESS;
}
static XrResult XRAPI_CALL drop(XrSwapchain sc, const XrSwapchainImageReleaseInfo *info) {
    uintptr_t eye = (uintptr_t)sc;
    assert(state[eye] == 2 && info->type == XR_TYPE_SWAPCHAIN_IMAGE_RELEASE_INFO);
    if (eye == 1 && fault == 4) return XR_ERROR_RUNTIME_FAILURE;
    state[eye] = 0;
    return XR_SUCCESS;
}
XrResult nexus_openxr_proc(XrInstance instance, const char *name, PFN_xrVoidFunction *out) {
    (void)instance;
    if (!strcmp(name,"xrAcquireSwapchainImage")) *out = (PFN_xrVoidFunction)take;
    else if (!strcmp(name,"xrWaitSwapchainImage")) *out = (PFN_xrVoidFunction)ready;
    else if (!strcmp(name,"xrReleaseSwapchainImage")) *out = (PFN_xrVoidFunction)drop;
    else return XR_ERROR_FUNCTION_UNSUPPORTED;
    return XR_SUCCESS;
}
int main(void) {
    NexusOpenXrCore core = {0};
    NexusOpenXrFrame frame = {0};
    frame.swapchains[0] = (XrSwapchain)1;
    frame.swapchains[1] = (XrSwapchain)2;
    for (fault = 0; fault <= 4; fault++) {
        memset(state,0,sizeof(state));
        XrResult r = nexus_openxr_acquire_images(&core,&frame);
        if (XR_SUCCEEDED(r)) r = nexus_openxr_release_images(&core,&frame);
        assert(XR_FAILED(r) == (fault != 0));
        assert(state[1] == (fault == 4 ? 2 : 0));
        assert(state[2] == (fault == 2 || fault == 3 ? 1 : 0));
    }
}
