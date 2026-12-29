#include "nexus_openxr_host.h"

#include <stdio.h>
#include <string.h>

int nexus_openxr_input_contract_validate(void) {
    return sizeof(NexusOpenXrInput) > 0 && XR_ACTION_TYPE_POSE_INPUT != XR_ACTION_TYPE_VIBRATION_OUTPUT;
}

XrResult nexus_openxr_create_actions(NexusOpenXrCore *core, NexusOpenXrInput *input) {
    if (!core || !input) return XR_ERROR_VALIDATION_FAILURE;
    PFN_xrCreateActionSet create_action_set = NULL;
    PFN_xrCreateAction create_action = NULL;
    XrResult result = nexus_openxr_proc(core->instance, "xrCreateActionSet", (PFN_xrVoidFunction *)&create_action_set);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrCreateAction", (PFN_xrVoidFunction *)&create_action);
    if (XR_FAILED(result)) return result;
    XrActionSetCreateInfo set_info = { XR_TYPE_ACTION_SET_CREATE_INFO };
    snprintf(set_info.actionSetName, XR_MAX_ACTION_SET_NAME_SIZE, "%s", "nexus_gameplay");
    snprintf(set_info.localizedActionSetName, XR_MAX_LOCALIZED_ACTION_SET_NAME_SIZE, "%s", "Nexus Gameplay");
    result = create_action_set(core->instance, &set_info, &input->action_set);
    if (XR_FAILED(result)) return result;
    PFN_xrStringToPath to_path = NULL;
    PFN_xrSuggestInteractionProfileBindings suggest = NULL;
    result = nexus_openxr_proc(core->instance, "xrStringToPath", (PFN_xrVoidFunction *)&to_path);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrSuggestInteractionProfileBindings", (PFN_xrVoidFunction *)&suggest);
    if (XR_FAILED(result)) return result;
    const char *hands[] = {"/user/hand/left", "/user/hand/right"};
    for (unsigned h = 0; h < 2; h++) {
        result = to_path(core->instance, hands[h], &input->hands[h]);
        if (XR_FAILED(result)) return result;
    }
    struct { const char *name; XrActionType type; XrAction *handle; } actions[] = {
        {"pose", XR_ACTION_TYPE_POSE_INPUT, &input->pose},
        {"select", XR_ACTION_TYPE_BOOLEAN_INPUT, &input->select},
        {"trigger", XR_ACTION_TYPE_FLOAT_INPUT, &input->trigger},
        {"grip", XR_ACTION_TYPE_FLOAT_INPUT, &input->grip},
        {"stick", XR_ACTION_TYPE_VECTOR2F_INPUT, &input->stick},
        {"primary", XR_ACTION_TYPE_BOOLEAN_INPUT, &input->primary},
        {"secondary", XR_ACTION_TYPE_BOOLEAN_INPUT, &input->secondary},
        {"click", XR_ACTION_TYPE_BOOLEAN_INPUT, &input->click},
        {"haptic", XR_ACTION_TYPE_VIBRATION_OUTPUT, &input->haptic_action}
    };
    for (unsigned a = 0; a < 9; a++) {
        XrActionCreateInfo info = { XR_TYPE_ACTION_CREATE_INFO };
        info.actionType = actions[a].type;
        info.countSubactionPaths = 2;
        info.subactionPaths = input->hands;
        snprintf(info.actionName, sizeof(info.actionName), "%s", actions[a].name);
        snprintf(info.localizedActionName, sizeof(info.localizedActionName), "%s", actions[a].name);
        result = create_action(input->action_set, &info, actions[a].handle);
        if (XR_FAILED(result)) return result;
    }
    const char *profiles[] = {"khr/simple_controller", "oculus/touch_controller",
                              "valve/index_controller", "microsoft/motion_controller", "htc/vive_controller"};
    for (unsigned p = 0; p < 5; p++) {
        XrInteractionProfileSuggestedBinding profile = { XR_TYPE_INTERACTION_PROFILE_SUGGESTED_BINDING };
        char path[XR_MAX_PATH_LENGTH];
        snprintf(path, sizeof(path), "/interaction_profiles/%s", profiles[p]);
        result = to_path(core->instance, path, &profile.interactionProfile);
        if (XR_FAILED(result)) return result;
        XrActionSuggestedBinding bindings[18];
        profile.suggestedBindings = bindings;
        for (unsigned h = 0; h < 2; h++) {
            const char *components[] = {
                "input/grip/pose", p ? NULL : "input/select/click", p ? "input/trigger/value" : NULL,
                !p ? NULL : p >= 3 ? "input/squeeze/click" : "input/squeeze/value",
                p && p < 4 ? "input/thumbstick" : NULL,
                p == 1 && !h ? "input/x/click" : p == 1 || p == 2 ? "input/a/click" : NULL,
                p == 1 && !h ? "input/y/click" : p == 1 || p == 2 ? "input/b/click" : NULL,
                p && p < 4 ? "input/thumbstick/click" : NULL, "output/haptic"
            };
            for (unsigned a = 0; a < 9; a++) {
                if (!components[a]) continue;
                XrActionSuggestedBinding *binding = &bindings[profile.countSuggestedBindings++];
                binding->action = *actions[a].handle;
                snprintf(path, sizeof(path), "%s/%s", hands[h], components[a]);
                result = to_path(core->instance, path, &binding->binding);
                if (XR_FAILED(result)) return result;
            }
        }
        result = suggest(core->instance, &profile);
        if (XR_FAILED(result) && !(p && result == XR_ERROR_PATH_UNSUPPORTED)) return result;
    }
    return XR_SUCCESS;
}

XrResult nexus_openxr_attach_actions(NexusOpenXrCore *core, NexusOpenXrInput *input) {
    if (!core || !input || input->action_set == XR_NULL_HANDLE) return XR_ERROR_VALIDATION_FAILURE;
    PFN_xrAttachSessionActionSets attach = NULL;
    XrResult result = nexus_openxr_proc(core->instance, "xrAttachSessionActionSets", (PFN_xrVoidFunction *)&attach);
    if (XR_FAILED(result)) return result;
    XrSessionActionSetsAttachInfo info = { XR_TYPE_SESSION_ACTION_SETS_ATTACH_INFO };
    info.countActionSets = 1;
    info.actionSets = &input->action_set;
    result = attach(core->session, &info);
    if (XR_FAILED(result)) return result;
    PFN_xrCreateActionSpace create = NULL;
    result = nexus_openxr_proc(core->instance, "xrCreateActionSpace", (PFN_xrVoidFunction *)&create);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrGetActionStateBoolean", (PFN_xrVoidFunction *)&input->boolean);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrGetActionStateFloat", (PFN_xrVoidFunction *)&input->scalar);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrGetActionStateVector2f", (PFN_xrVoidFunction *)&input->vector);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrGetActionStatePose", (PFN_xrVoidFunction *)&input->pose_state);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrLocateSpace", (PFN_xrVoidFunction *)&input->locate);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrSyncActions", (PFN_xrVoidFunction *)&input->sync);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrApplyHapticFeedback", (PFN_xrVoidFunction *)&input->apply);
    if (XR_FAILED(result)) return result;
    result = nexus_openxr_proc(core->instance, "xrStopHapticFeedback", (PFN_xrVoidFunction *)&input->stop);
    if (XR_FAILED(result)) return result;
    for (unsigned h = 0; h < 2; h++) {
        XrActionSpaceCreateInfo space = { XR_TYPE_ACTION_SPACE_CREATE_INFO };
        space.action = input->pose;
        space.subactionPath = input->hands[h];
        space.poseInActionSpace.orientation.w = 1;
        result = create(core->session, &space, &input->spaces[h]);
        if (XR_FAILED(result)) return result;
    }
    return XR_SUCCESS;
}

XrResult nexus_openxr_sync_actions(NexusOpenXrCore *core, NexusOpenXrInput *input, XrTime time) {
    memset(input->sample, 0, sizeof(input->sample));
    if (core->session_state != XR_SESSION_STATE_FOCUSED) return XR_SUCCESS;
    XrActiveActionSet active = { input->action_set, XR_NULL_PATH };
    XrActionsSyncInfo info = { XR_TYPE_ACTIONS_SYNC_INFO };
    info.countActiveActionSets = 1;
    info.activeActionSets = &active;
    XrResult result = input->sync(core->session, &info);
    if (result != XR_SUCCESS) return result;
    for (unsigned h = 0; h < 2; h++) {
        float *s = input->sample[h];
        XrActionStateGetInfo query = { XR_TYPE_ACTION_STATE_GET_INFO };
        query.subactionPath = input->hands[h];
        query.action = input->pose;
        XrActionStatePose pose = { XR_TYPE_ACTION_STATE_POSE };
        result = input->pose_state(core->session, &query, &pose);
        if (XR_FAILED(result)) return result;
        if (!pose.isActive) continue;
        s[0] = 1;
        XrSpaceLocation loc = { XR_TYPE_SPACE_LOCATION };
        result = input->locate(input->spaces[h], core->local_space, time, &loc);
        if (XR_FAILED(result)) return result;
        const XrSpaceLocationFlags tracked = XR_SPACE_LOCATION_POSITION_VALID_BIT | XR_SPACE_LOCATION_ORIENTATION_VALID_BIT |
            XR_SPACE_LOCATION_POSITION_TRACKED_BIT | XR_SPACE_LOCATION_ORIENTATION_TRACKED_BIT;
        if ((loc.locationFlags & tracked) != tracked) continue;
        s[1] = 1;
        s[2] = loc.pose.position.x; s[3] = loc.pose.position.y; s[4] = loc.pose.position.z;
        s[5] = loc.pose.orientation.x; s[6] = loc.pose.orientation.y;
        s[7] = loc.pose.orientation.z; s[8] = loc.pose.orientation.w;
        XrAction buttons[] = {input->select, input->primary, input->secondary, input->click};
        for (unsigned b = 0; b < 4; b++) {
            XrActionStateBoolean state = { XR_TYPE_ACTION_STATE_BOOLEAN };
            query.action = buttons[b];
            result = input->boolean(core->session, &query, &state);
            if (XR_FAILED(result)) return result;
            s[b ? 13+b : 9] = state.isActive && state.currentState;
        }
        for (unsigned a = 0; a < 2; a++) {
            XrActionStateFloat state = { XR_TYPE_ACTION_STATE_FLOAT };
            query.action = a ? input->grip : input->trigger;
            result = input->scalar(core->session, &query, &state);
            if (XR_FAILED(result)) return result;
            if (state.isActive) s[10+a] = state.currentState;
        }
        XrActionStateVector2f stick = { XR_TYPE_ACTION_STATE_VECTOR2F };
        query.action = input->stick;
        result = input->vector(core->session, &query, &stick);
        if (XR_FAILED(result)) return result;
        if (stick.isActive) { s[12] = stick.currentState.x; s[13] = stick.currentState.y; }
    }
    return XR_SUCCESS;
}

XrResult nexus_openxr_apply_haptic(NexusOpenXrCore *core, NexusOpenXrInput *input, unsigned hand, float amplitude, XrDuration duration) {
    if (hand > 1 || !(amplitude >= 0 && amplitude <= 1)) return XR_ERROR_VALIDATION_FAILURE;
    XrHapticActionInfo action_info = { XR_TYPE_HAPTIC_ACTION_INFO };
    action_info.action = input->haptic_action;
    action_info.subactionPath = input->hands[hand];
    if (!amplitude) return input->stop(core->session, &action_info);
    XrHapticVibration vibration = { XR_TYPE_HAPTIC_VIBRATION };
    vibration.amplitude = amplitude;
    vibration.duration = duration;
    vibration.frequency = XR_FREQUENCY_UNSPECIFIED;
    return input->apply(core->session, &action_info, (const XrHapticBaseHeader *)&vibration);
}
