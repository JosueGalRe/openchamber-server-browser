// The dock's icons: 24-pixel strokes in the button's own color.
import type { JSX } from "@solidjs/web";

const Svg = (props: { children: JSX.Element }): JSX.Element => (
  <svg
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    stroke-width="1.75"
    stroke-linecap="round"
    stroke-linejoin="round"
  >
    {props.children}
  </svg>
);

export const BackIcon = (): JSX.Element => (
  <Svg>
    <path d="m15 18-6-6 6-6" />
    <line x1="9" y1="12" x2="20" y2="12" />
  </Svg>
);

export const ForwardIcon = (): JSX.Element => (
  <Svg>
    <path d="m9 18 6-6-6-6" />
    <line x1="4" y1="12" x2="15" y2="12" />
  </Svg>
);

export const ReloadIcon = (): JSX.Element => (
  <Svg>
    <path d="M20 11a8 8 0 1 0-2.34 5.66" />
    <path d="M20 4v7h-7" />
  </Svg>
);

export const StopIcon = (): JSX.Element => (
  <Svg>
    <line x1="6" y1="6" x2="18" y2="18" />
    <line x1="18" y1="6" x2="6" y2="18" />
  </Svg>
);

/** The page tab's close, drawn a little inside its box. */
export const CloseIcon = (): JSX.Element => (
  <Svg>
    <line x1="7" y1="7" x2="17" y2="17" />
    <line x1="17" y1="7" x2="7" y2="17" />
  </Svg>
);

export const SelectMenusIcon = (): JSX.Element => (
  <Svg>
    <path d="m7 15 5 5 5-5" />
    <path d="m7 9 5-5 5 5" />
  </Svg>
);

export const DevToolsIcon = (): JSX.Element => (
  <Svg>
    <path d="m8 7-5 5 5 5" />
    <path d="m16 7 5 5-5 5" />
    <line x1="14" y1="4" x2="10" y2="20" />
  </Svg>
);

export const KeyboardIcon = (): JSX.Element => (
  <Svg>
    <path d="M4 6h16a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
    <path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M8 14h8" />
  </Svg>
);

export const RotateIcon = (): JSX.Element => (
  <Svg>
    <path d="M4 12a8 8 0 0 1 13.66-5.66L20 8.5" />
    <path d="M20 3.5v5h-5" />
    <path d="M20 12a8 8 0 0 1-13.66 5.66L4 15.5" />
    <path d="M4 20.5v-5h5" />
  </Svg>
);

export const MobileIcon = (): JSX.Element => (
  <Svg>
    <path d="M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1z" />
    <line x1="11" y1="18" x2="13" y2="18" />
  </Svg>
);

export const CheckIcon = (): JSX.Element => (
  <Svg>
    <path d="m5 12 5 5 9-10" />
  </Svg>
);

export const PlusIcon = (): JSX.Element => (
  <Svg>
    <line x1="12" y1="5" x2="12" y2="19" />
    <line x1="5" y1="12" x2="19" y2="12" />
  </Svg>
);
