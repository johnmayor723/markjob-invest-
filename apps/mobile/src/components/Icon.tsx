import Svg, { Circle, Path, Rect } from "react-native-svg";

const P: Record<string, React.ReactNode> = {
  home: <Path d="M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" />,
  map: <><Path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z" /><Path d="M9 4v14M15 6v14" /></>,
  card: <><Rect x="3" y="5" width="18" height="14" rx="2" /><Path d="M3 10h18" /></>,
  file: <><Path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z" /><Path d="M14 3v5h5M9 13h6M9 17h6" /></>,
  user: <><Circle cx="12" cy="8" r="4" /><Path d="M4 21c1-4 4-6 8-6s7 2 8 6" /></>,
  list: <Path d="M8 6h13M8 12h13M8 18h13M3 6h1M3 12h1M3 18h1" />,
  plus: <><Circle cx="12" cy="12" r="9" /><Path d="M12 8v8M8 12h8" /></>,
  grid: <><Rect x="3" y="3" width="7" height="7" rx="1" /><Rect x="14" y="3" width="7" height="7" rx="1" /><Rect x="3" y="14" width="7" height="7" rx="1" /><Rect x="14" y="14" width="7" height="7" rx="1" /></>,
  coin: <><Circle cx="12" cy="12" r="9" /><Path d="M15 9.5c-.5-1-1.6-1.5-3-1.5-1.7 0-3 .8-3 2s1.3 1.7 3 2 3 .8 3 2-1.3 2-3 2c-1.4 0-2.5-.5-3-1.5M12 6v2M12 16v2" /></>,
  check: <><Path d="M9 12l2 2 4-4" /><Circle cx="12" cy="12" r="9" /></>,
  bell: <><Path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8" /><Path d="M10 20a2 2 0 0 0 4 0" /></>,
  chart: <Path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />,
  back: <Path d="M15 18l-6-6 6-6" />,
  chevron: <Path d="M9 6l6 6-6 6" />,
  close: <Path d="M6 6l12 12M18 6L6 18" />,
  play: <Path d="M8 5v14l11-7z" />,
  search: <><Circle cx="11" cy="11" r="7" /><Path d="M20 20l-4-4" /></>,
  upload: <><Path d="M12 16V4M7 9l5-5 5 5" /><Path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>,
  finger: <Path d="M12 11v3M8.5 8.5A5 5 0 0 1 17 12v2M7 12v2a5 5 0 0 0 1 3M12 4a8 8 0 0 1 8 8v1M4 13v-1a8 8 0 0 1 3-6.2M15 18a9 9 0 0 1-1 3M10 15a12 12 0 0 1-1 4" />,
  expand: <Path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  pin: <><Path d="M12 21s-7-6.5-7-11a7 7 0 0 1 14 0c0 4.5-7 11-7 11z" /><Circle cx="12" cy="10" r="2.5" /></>,
  logout: <><Path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4" /><Path d="M10 17l-5-5 5-5M5 12h11" /></>,
  briefcase: <><Rect x="3" y="7" width="18" height="13" rx="2" /><Path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /></>,
};

export function Icon({ name, size = 22, color = "currentColor", fill = "none", stroke = 1.8 }: { name: keyof typeof P | string; size?: number; color?: string; fill?: string; stroke?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={name === "play" ? color : fill} stroke={name === "play" ? "none" : color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {P[name]}
    </Svg>
  );
}
