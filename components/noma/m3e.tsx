"use client";

import type { ComponentProps } from "react";
import "@m3e/icons/rounded/add";
import "@m3e/icons/rounded/air";
import "@m3e/icons/rounded/analytics";
import "@m3e/icons/rounded/check_circle";
import "@m3e/icons/rounded/chevron_right";
import "@m3e/icons/rounded/close";
import "@m3e/icons/rounded/close_fullscreen";
import "@m3e/icons/rounded/cloud";
import "@m3e/icons/rounded/eco";
import "@m3e/icons/rounded/error";
import "@m3e/icons/rounded/flight";
import "@m3e/icons/rounded/grid_view";
import "@m3e/icons/rounded/info";
import "@m3e/icons/rounded/keyboard_arrow_down";
import "@m3e/icons/rounded/keyboard_arrow_up";
import "@m3e/icons/rounded/light_mode";
import "@m3e/icons/rounded/local_fire_department";
import "@m3e/icons/rounded/memory";
import "@m3e/icons/rounded/monitoring";
import "@m3e/icons/rounded/notifications";
import "@m3e/icons/rounded/open_in_full";
import "@m3e/icons/rounded/photo_camera";
import "@m3e/icons/rounded/potted_plant";
import "@m3e/icons/rounded/refresh";
import "@m3e/icons/rounded/schedule";
import "@m3e/icons/rounded/science";
import "@m3e/icons/rounded/search";
import "@m3e/icons/rounded/send";
import "@m3e/icons/rounded/settings";
import "@m3e/icons/rounded/star_shine";
import "@m3e/icons/rounded/stop";
import "@m3e/icons/rounded/thermostat";
import "@m3e/icons/rounded/timer";
import "@m3e/icons/rounded/toys_fan";
import "@m3e/icons/rounded/tune";
import "@m3e/icons/rounded/upload_file";
import "@m3e/icons/rounded/videocam";
import "@m3e/icons/rounded/warning";
import "@m3e/icons/rounded/water_drop";
import "@m3e/icons/rounded/water_ec";
import "@m3e/icons/rounded/water_ph";
import "@m3e/icons/rounded/wb_sunny";
import "@m3e/icons/rounded/wifi";
import "@m3e/icons/rounded/wifi_off";

import { M3eIcon } from "@m3e/react/icon";

export { M3eBadge } from "@m3e/react/badge";
export { M3eButton } from "@m3e/react/button";
export { M3eButtonGroup } from "@m3e/react/button-group";
export { M3eCard } from "@m3e/react/card";
export { M3eChipSet, M3eSuggestionChip } from "@m3e/react/chips";
export { M3eDivider } from "@m3e/react/divider";
export { M3eAccordion, M3eExpansionPanel } from "@m3e/react/expansion-panel";
export { M3eFab } from "@m3e/react/fab";
export { M3eFormField } from "@m3e/react/form-field";
export { M3eHeading } from "@m3e/react/heading";
export { M3eIcon } from "@m3e/react/icon";
export { M3eIconButton } from "@m3e/react/icon-button";
export { M3eLoadingIndicator } from "@m3e/react/loading-indicator";
export { M3eOption } from "@m3e/react/option";
export { M3eLinearProgressIndicator } from "@m3e/react/progress-indicator";
export { M3eSelect } from "@m3e/react/select";
export { M3eShape } from "@m3e/react/shape";
export { M3eSlider, M3eSliderThumb } from "@m3e/react/slider";
export { M3eSwitch } from "@m3e/react/switch";
export { M3eTheme } from "@m3e/react/theme";

/**
 * Renders a registered SVG Material Symbol (rounded) via M3eIcon so icons never fall back to raw text.
 */
export function NomaIcon(
  props: Omit<ComponentProps<typeof M3eIcon>, "variant">,
) {
  return <M3eIcon {...props} variant="rounded" />;
}
