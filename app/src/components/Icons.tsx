import React from 'react';
import Svg, { Circle, Ellipse, Path, Rect } from 'react-native-svg';
import { IconId } from '../types';

type P = { size?: number; color?: string; stroke?: number };

const MACHINE: Record<IconId, (c: string) => React.ReactNode> = {
  dumbbell: () => <Path d="M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11" />,
  barbell: () => <Path d="M2 12h20M5 8.5v7M8 6.5v11M16 6.5v11M19 8.5v7" />,
  bench: () => <Path d="M2 6h20M5 4v4M19 4v4M4 14h16M7 14v6M17 14v6M10 14l2-4 2 4" />,
  cable: () => <Path d="M4 21V3h16v18M4 4h16M12 4v9M9 13h6M10.5 13l-1 5h5l-1-5" />,
  legpress: () => <Path d="M3 20h18M5 20l5-7h4M10 13l-2.5-5M14.5 3.5l6 6-2.5 2.5-6-6z" />,
  machine: () => <><Rect x={3} y={3} width={6} height={18} rx={1} /><Path d="M3 8h6M3 12h6M3 16h6M13 21v-5h7M13 16V9M13 9h5" /></>,
  pullup: () => <Path d="M2 4h20M6 4v3M18 4v3M8 7h8M12 9v6M9 21l3-6 3 6" />,
  mat: () => <><Path d="M2 18h20M4 18c1-5 5-8 10-8h3" /><Circle cx={17} cy={8} r={2} /></>,
  treadmill: () => <><Path d="M3 19h13l5-3M16 19V6h3M8 15h5M10 9l-2 3 3 1 1 3" /><Circle cx={12} cy={5.5} r={1.5} /></>,
  bike: () => <><Circle cx={7} cy={16} r={3.5} /><Path d="M7 16l4-7h5M11 9l3 7M9 6h3M16 9l1.5-3H20M14 16h4l-1-7" /></>,
  elliptical: () => <><Ellipse cx={11} cy={17} rx={7} ry={2.5} /><Path d="M18 17l2-12M17 5h4M6 17l4-9h4" /></>,
  rower: () => <><Path d="M2 18h20M4 18v-3h4M16 15h5v3M9 15l3-5h3M15 10l3 1" /><Circle cx={13} cy={8.5} r={1.5} /></>,
  stairs: () => <Path d="M3 20h4v-4h4v-4h4V8h4V4h2" />,
  custom: () => <><Circle cx={12} cy={12} r={8} /><Circle cx={12} cy={12} r={2.5} /></>,
};

export function MachineIcon({ id, size = 24, color = '#fff', stroke = 2 }: P & { id: IconId | string }) {
  const f = MACHINE[id as IconId] || MACHINE.custom;
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      {f(color)}
    </Svg>
  );
}

const UI: Record<string, string> = {
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6L6 18',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4z',
  spark: 'M12 3l1.8 4.7L18.5 9l-4.7 1.8L12 15.5l-1.8-4.7L5.5 9l4.7-1.3zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  calendar: 'M3 8a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3zM3 10h18M8 3v4M16 3v4',
  apple: 'M12 7c-1.5-2-5-2.2-6.5.2C3.8 10 5 15.5 8 19c1.2 1.4 2.6 1.6 4 .8 1.4.8 2.8.6 4-.8 3-3.5 4.2-9 2.5-11.8C17 4.8 13.5 5 12 7zM12 7c0-2 1-3.5 3-4',
  dumbbell: 'M6.5 7v10M3.5 9.5v5M17.5 7v10M20.5 9.5v5M6.5 12h11',
  play: 'M7 4l13 8-13 8z',
  pause: 'M7 5h3v14H7zM14 5h3v14h-3z',
  refresh: 'M21 12a9 9 0 1 1-3-6.7L21 8M21 3v5h-5',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  backspace: 'M21 5H9l-6 7 6 7h12zM17 9l-5 6M12 9l5 6',
  fingerprint: 'M12 11v3M8 9.5a4 4 0 0 1 8 0V14a8 8 0 0 1-1 4M8 13v1a8 8 0 0 0 1.5 4.6M5 8a7.5 7.5 0 0 1 14 0M5 12v2a11 11 0 0 0 1 4.5M19 12v1.5',
  trash: 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3',
  music: 'M9 18V5l12-2v13M9 18a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM21 16a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  water: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  check: 'M5 12l5 5L20 7',
  lock: 'M6 11h12v10H6zM8 11V7a4 4 0 0 1 8 0v4',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};

export function Icon({ name, size = 22, color = '#fff', stroke = 2, fill }: P & { name: keyof typeof UI | string; fill?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill={fill || 'none'} stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <Path d={UI[name] || UI.plus} />
      {name === 'camera' ? <Circle cx={12} cy={13} r={3.5} /> : null}
    </Svg>
  );
}

/** Logo: un disco visto di fronte, nei tre colori dei dischi olimpici. */
export function Logo({ size = 40 }: { size?: number }) {
  const r = 50, cx = 50, cy = 50;
  const arc = (a0: number, a1: number) => {
    const p = (a: number) => [cx + r * Math.cos(((a - 90) * Math.PI) / 180), cy + r * Math.sin(((a - 90) * Math.PI) / 180)];
    const [x0, y0] = p(a0), [x1, y1] = p(a1);
    return `M${cx} ${cy}L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z`;
  };
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={arc(0, 120)} fill="#3D6BFF" />
      <Path d={arc(120, 240)} fill="#FF4B3E" />
      <Path d={arc(240, 360)} fill="#FFC928" />
      <Circle cx={50} cy={50} r={18} fill="#0E1014" />
    </Svg>
  );
}
