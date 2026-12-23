import { DeviceTabs } from "@/lib/analytics/types";
import { Chrome, Safari } from "@/ui/shared/icons/devices";
import {
  AppleLogo,
  Cube,
  Desktop,
  GamingConsole,
  MobilePhone,
  TV,
  Tablet,
  Watch,
  Window,
} from "@dub/ui/icons";
import { TRIGGER_DISPLAY } from "./trigger-display";

export function DeviceIcon({
  display,
  tab,
  className,
}: {
  display: string;
  tab: DeviceTabs;
  className: string;
}) {
  if (tab === "devices") {
    switch (display) {
      case "Desktop":
        return <Desktop className={className} />;
      case "Mobile":
        return <MobilePhone className={className} />;
      case "Tablet":
        return <Tablet className={className} />;
      case "Wearable":
        return <Watch className={className} />;
      case "Console":
        return <GamingConsole className={className} />;
      case "Smarttv":
        return <TV className={className} />;
      default:
        return <Desktop className={className} />;
    }
  } else if (tab === "browsers") {
    switch (display) {
      case "Chrome":
        return <Chrome className={className} />;
      case "Safari":
      case "Mobile Safari":
        return <Safari className={className} />;
      case "Unknown":
        return <Window className={className} />;
      default:
        // Caleto: built-in icon; no images from outside servers.
        return <Window className={className} />;
    }
  } else if (tab === "os") {
    switch (display) {
      case "Mac OS":
        return <AppleLogo className="-ml-1 h-5 w-5" />;
      case "iOS":
        return <AppleLogo className="-ml-1 h-5 w-5" />;
      case "Unknown":
        return <Cube className={className} />;
      default:
        // Caleto: built-in icon; no images from outside servers.
        return <Desktop className={className} />;
    }
  } else if (tab === "triggers") {
    const { icon: Icon } = TRIGGER_DISPLAY[display ?? "link"];
    return <Icon className={className} />;
  } else {
    return <Cube className={className} />;
  }
}
