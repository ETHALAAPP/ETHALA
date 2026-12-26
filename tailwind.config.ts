import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import tailwindcssRtl from "tailwindcss-rtl";
import plugin from "tailwindcss/plugin";

export default {
	/* `!field` in a script is a condition, not the class with « important ». */
	blocklist: ["!field"],
	darkMode: ["selector", '[data-theme="dark"]'],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			/* Gutters: mobile 16 · large mobile/tablet 20-24 ·
			   desktop 24-32. A flat 2rem cost 8% of a 390px viewport. */
			padding: {
				DEFAULT: '1rem',
				sm: '1.5rem',
				lg: '2rem'
			},
			screens: {
				'2xl': '1400px'
			}
		},
			extend: {
				fontFamily: {
					/* ONE family, both scripts (since 1.4). Readex Pro was drawn for Arabic and Latin together, so
					   the two scripts share weight, x-height and rhythm instead of
					   Inter beside a Noto fallback that never matched it. Self-hosted
					   through @fontsource (imported in main.tsx): no request to a
					   third-party font host, and the PWA has it offline. */
					sans: ["Readex Pro Variable", "ui-sans-serif", "system-ui", "sans-serif"]
				},
				/* Type scale (ETHALA 1.5 « Le Fil », DESIGN-SYSTEM-CONTRACT §2.1). Operate
				   screens use eight steps: h1 (fluid 24→30) · title 20 · name 17 · base 16 ·
				   ui 15 · sm 14 · caption 13 · xs 12 (graphic labels only, never running
				   text). The entry alone adds the persuade steps (display-entry,
				   persuade-2/-3, lead). Readex Pro is wide, so sizes sit a step below
				   where Inter's were; display roles tighten their tracking. */
				fontSize: {
					display: ['2.125rem', { lineHeight: '1.08', letterSpacing: '-0.03em' }],
					'display-lg': ['3.25rem', { lineHeight: '1.04', letterSpacing: '-0.035em' }],
					h1: ['clamp(1.5rem, 1.2vw + 1.125rem, 1.875rem)', { lineHeight: '1.14', letterSpacing: '-0.025em' }],
						title: ['1.25rem', { lineHeight: '1.25', letterSpacing: '-0.015em' }],
					price: ['1.25rem', { lineHeight: '1.2', letterSpacing: '-0.02em' }],
					name: ['1.0625rem', { lineHeight: '1.3', letterSpacing: '-0.01em' }],
					ui: ['0.9375rem', { lineHeight: '1.4' }],
					caption: ['0.8125rem', { lineHeight: '1.4' }],
					'display-entry': ['clamp(2.25rem, 10.4vw, 3.5rem)', { lineHeight: '1.02', letterSpacing: '-0.035em' }],
					'display-entry-lg': ['clamp(2.5rem, 4.45vw, 4.5rem)', { lineHeight: '1.0', letterSpacing: '-0.035em' }],
					'persuade-2': ['clamp(1.875rem, 2.8vw, 2.75rem)', { lineHeight: '1.06', letterSpacing: '-0.03em' }],
					'persuade-3': ['clamp(1.625rem, 2.3vw, 2.25rem)', { lineHeight: '1.1', letterSpacing: '-0.025em' }],
					lead: ['clamp(1.0625rem, 1.39vw, 1.3125rem)', { lineHeight: '1.5' }]
				},
				/* Palette 2.0 (src/index.css): twenty-seven colours, read through
				   the role they play. No component names a HEX value. */
				colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				/* The lit part of a journey rail; the outline of a selection; the
				   neutral ring of a locked or future step. */
				thread: 'hsl(var(--thread))',
				'select-outline': 'hsl(var(--select-outline))',
				'rail-locked': 'hsl(var(--rail-locked))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				ivory: 'hsl(var(--ivory))',
				foreground: 'hsl(var(--foreground))',
				/* Dates, metadata, placeholders — on white only. */
				tertiary: 'hsl(var(--tertiary))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
					hover: 'hsl(var(--primary-hover))',
					pressed: 'hsl(var(--primary-pressed))',
					soft: 'hsl(var(--primary-soft))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
					hover: 'hsl(var(--secondary-hover))'
				},
				disabled: {
					DEFAULT: 'hsl(var(--disabled))',
					foreground: 'hsl(var(--disabled-foreground))'
				},
				/* The unfilled part of a meter. */
				track: 'hsl(var(--track))',
				thumb: 'hsl(var(--thumb))',
				raised: { DEFAULT: 'hsl(var(--raised))', hover: 'hsl(var(--raised-hover))' },
				/* Deep teal as a ground: the same in light and dark. */
				brand: { DEFAULT: 'hsl(var(--brand-ground))', foreground: 'hsl(var(--brand-foreground))' },
				/* Golden amber: stars, the current tab's underline, unread dots.
				   Never text, never the only cue. `soft`: pins, food provided. */
				highlight: {
					DEFAULT: 'hsl(var(--highlight))',
					foreground: 'hsl(var(--highlight-foreground))',
					soft: 'hsl(var(--highlight-soft))'
				},
				luminous: 'hsl(var(--luminous))',
				'deep-shadow': 'hsl(var(--deep-shadow))',
				/* The two spaces' grounds, addressable together (the split screen
				   paints both). Everywhere else read `background`. */
				owner: 'hsl(var(--owner-ground))',
				art: 'hsl(var(--art-ground))',
				sitter: 'hsl(var(--sitter-ground))',
				success: {
					DEFAULT: 'hsl(var(--success))',
					foreground: 'hsl(var(--success-foreground))',
					soft: 'hsl(var(--success-soft))'
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))',
					soft: 'hsl(var(--warning-soft))'
				},
				info: {
					DEFAULT: 'hsl(var(--info))',
					foreground: 'hsl(var(--info-foreground))',
					soft: 'hsl(var(--info-soft))'
				},
				favorite: 'hsl(var(--favorite))',
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))',
					soft: 'hsl(var(--destructive-soft))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
			},
			/* ETHALA radius scale: sm 10 · md 14 · lg 18 · xl 22 · 2xl 28 ·
			   3xl 36 · full. Cards are xl, message bubbles 2xl, sheets, the
			   hero and the composer 3xl, every
			   button and chip full (the pill). */
			/* Portraits (src/index.css). */
			size: {
				'portrait-note': 'var(--portrait-note)',
				'portrait-row': 'var(--portrait-row)',
				'portrait-card': 'var(--portrait-card)',
				'portrait-head': 'var(--portrait-head)',
			},
			borderRadius: {
				/* Three corners (ETHALA 2.0): 14px for a field and what sits
				   inside a card, 24px for a card, 32px for a sheet, a map or a
				   large panel. An action is a full pill. `sm` is for the small
				   parts of a control. */
				'3xl': 'var(--corner-sheet)',
				'2xl': 'var(--corner-card)',
				xl: 'var(--corner-card)',
				lg: 'var(--radius)',
				md: 'var(--radius)',
				sm: 'calc(var(--radius) - 4px)'
			},
			/* One light source, above and slightly in front: every shadow has a
			   y offset and a soft blur, in black (palette 2.0).
			   `card` is a resting white surface on the mist ground; `pill` a white
			   control on it; `raised` something that genuinely floats (the tab
			   bar, popovers, sheets). */
			boxShadow: {
				card: '0 1px 2px hsl(var(--shadow) / 0.05), 0 8px 24px -6px hsl(var(--shadow) / 0.08)',
				pill: '0 1px 2px hsl(var(--shadow) / 0.06), 0 4px 12px -3px hsl(var(--shadow) / 0.10)',
				raised: '0 2px 6px hsl(var(--shadow) / 0.06), 0 18px 40px -10px hsl(var(--shadow) / 0.22)',
				'chrome-b': '0 1px 0 0 hsl(var(--border))',
				'chrome-t': '0 -10px 24px -14px hsl(var(--shadow) / 0.18)'
			},
			transitionTimingFunction: {
				/* The motion system's curves (src/index.css, src/lib/motion.ts). */
				out: 'var(--ease-out)',
				'in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
				move: 'var(--ease-move)',
				drawer: 'var(--ease-drawer)',
				draw: 'var(--ease-draw)'
			},
			keyframes: {
				'fade-in': {
					'0%': { opacity: '0', transform: 'translateY(6px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' }
				},
				'scale-in': {
					'0%': { transform: 'scale(0.96)', opacity: '0' },
					'100%': { transform: 'scale(1)', opacity: '1' }
				},
				/* A check or a count appearing inside a control. */
				pop: {
					'0%': { opacity: '0', transform: 'scale(0.85)' },
					'100%': { opacity: '1', transform: 'scale(1)' }
				}
			},
			/* Durations (design system §24, retuned 1.4): press 120-160ms,
			   standard 180-240ms, arrival 280ms, sheet 300ms. */
			animation: {
				'fade-in': 'fade-in 0.22s var(--ease-out)',
				'scale-in': 'scale-in 0.18s var(--ease-out)',
				pop: 'pop 0.18s var(--ease-out) both',
			}
		}
	},
	plugins: [
		tailwindcssAnimate,
		tailwindcssRtl,
		/* A screen wider than it is tall enough to lay the welcome scene beside
		   its text (ETHALA 1.0). A VARIANT, not a `screens` entry: an object
		   screen (`{ raw }`) makes Tailwind drop every `min-[…]` / `max-[…]`
		   variant in the project. */
		plugin(({ addVariant }) => addVariant("landscape-wide", "@media (min-aspect-ratio: 5/4)")),
	],
} satisfies Config;
