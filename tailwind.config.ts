import type { Config } from "tailwindcss";
import tailwindcssAnimate from "tailwindcss-animate";
import tailwindcssRtl from "tailwindcss-rtl";
import plugin from "tailwindcss/plugin";

export default {
	darkMode: ["class"],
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
					/* Alias of h1 since 1.5: one page-title size, fluid. */
					'h1-lg': ['clamp(1.5rem, 1.2vw + 1.125rem, 1.875rem)', { lineHeight: '1.14', letterSpacing: '-0.025em' }],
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
				colors: {
				border: 'hsl(var(--border))',
				input: 'hsl(var(--input))',
				/* Le Fil (1.5): the terracotta thread, ticks, knots and rail progress
				   (an alias of --brand, decorative); the ink selection outline; the
				   neutral ring of a locked or future step. */
				thread: 'hsl(var(--thread))',
				'select-outline': 'hsl(var(--select-outline))',
				'rail-locked': 'hsl(var(--rail-locked))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))',
					hover: 'hsl(var(--primary-hover))',
					soft: 'hsl(var(--primary-soft))',
					deep: 'hsl(var(--primary-deep))',
					'on-deep': 'hsl(var(--primary-on-deep))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))',
					hover: 'hsl(var(--secondary-hover))'
				},
				/* Filled-control track: slider, progress, switch-off state. */
				track: 'hsl(var(--track))',
				/* ETHALA terracotta: warmth, restrictions and the labelled cancel
				   action — never a primary fill, focus or selection. */
				brand: {
					DEFAULT: 'hsl(var(--brand))',
					foreground: 'hsl(var(--brand-foreground))',
					soft: 'hsl(var(--brand-soft))',
					hover: 'hsl(var(--brand-hover))'
				},
				/* Warm supporting surfaces for animals and people (illustration
				   tiles). Never a state colour — see src/index.css. */
				sand: 'hsl(var(--sand))',
				sky: 'hsl(var(--sky))',
				/* The two spaces' grounds and surfaces, addressable together
				   (the split screen paints both). Everywhere else, read
				   `background` / `card`: `html[data-space]` swaps them. */
				owner: {
					DEFAULT: 'hsl(var(--owner-ground))',
					surface: 'hsl(var(--owner-surface))'
				},
				sitter: {
					DEFAULT: 'hsl(var(--sitter-ground))',
					surface: 'hsl(var(--sitter-surface))'
				},
				success: {
					DEFAULT: 'hsl(var(--success))',
					foreground: 'hsl(var(--success-foreground))'
				},
				warning: {
					DEFAULT: 'hsl(var(--warning))',
					foreground: 'hsl(var(--warning-foreground))'
				},
				info: {
					DEFAULT: 'hsl(var(--info))',
					foreground: 'hsl(var(--info-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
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
				sidebar: {
					DEFAULT: 'hsl(var(--sidebar-background))',
					foreground: 'hsl(var(--sidebar-foreground))',
					primary: 'hsl(var(--sidebar-primary))',
					'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
					accent: 'hsl(var(--sidebar-accent))',
					'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
					border: 'hsl(var(--sidebar-border))',
					ring: 'hsl(var(--sidebar-ring))'
				}
			},
			/* ETHALA radius scale: sm 10 · md 14 · lg 18 · xl 22 · 2xl 28 ·
			   3xl 36 · full. Cards are xl, message bubbles 2xl, sheets, the
			   hero and the composer 3xl, every
			   button and chip full (the pill). */
			borderRadius: {
				'3xl': 'calc(var(--radius) + 22px)',
				'2xl': 'calc(var(--radius) + 14px)',
				xl: 'calc(var(--radius) + 8px)',
				lg: 'calc(var(--radius) + 4px)',
				md: 'var(--radius)',
				sm: 'calc(var(--radius) - 4px)'
			},
			/* One light source, above and slightly in front: every shadow has a
			   y offset and a soft blur, tinted from the ink rather than black.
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
				/* Emil Kowalski's ease-out family: fast start, long settle. */
				out: 'cubic-bezier(0.23, 1, 0.32, 1)',
				'in-out': 'cubic-bezier(0.77, 0, 0.175, 1)',
				drawer: 'cubic-bezier(0.32, 0.72, 0, 1)',
				/* « Passer le fil »: the entry thread only, never a UI transition. */
				draw: 'cubic-bezier(0.65, 0, 0.35, 1)'
			},
			keyframes: {
				'accordion-down': {
					from: { height: '0', opacity: '0' },
					to: { height: 'var(--radix-accordion-content-height)', opacity: '1' }
				},
				'accordion-up': {
					from: { height: 'var(--radix-accordion-content-height)', opacity: '1' },
					to: { height: '0', opacity: '0' }
				},
				'fade-in': {
					'0%': { opacity: '0', transform: 'translateY(6px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' }
				},
				'fade-out': {
					'0%': { opacity: '1', transform: 'translateY(0)' },
					'100%': { opacity: '0', transform: 'translateY(6px)' }
				},
				'scale-in': {
					'0%': { transform: 'scale(0.96)', opacity: '0' },
					'100%': { transform: 'scale(1)', opacity: '1' }
				},
				'scale-out': {
					from: { transform: 'scale(1)', opacity: '1' },
					to: { transform: 'scale(0.96)', opacity: '0' }
				},
				/* A screen arriving: content rises 6px into place. Starts from
				   opacity 0.01 rather than 0 so the first frame is never a blank
				   page if the animation is skipped. */
				'page-in': {
					'0%': { opacity: '0.01', transform: 'translateY(6px)' },
					'100%': { opacity: '1', transform: 'translateY(0)' }
				},
				/* A check or a count appearing inside a control. */
				pop: {
					'0%': { opacity: '0', transform: 'scale(0.85)' },
					'100%': { opacity: '1', transform: 'scale(1)' }
				},
				'slide-in-right': {
					'0%': { transform: 'translateX(100%)' },
					'100%': { transform: 'translateX(0)' }
				},
				'slide-out-right': {
					'0%': { transform: 'translateX(0)' },
					'100%': { transform: 'translateX(100%)' }
				}
			},
			/* Durations (design system §24, retuned 1.4): press 120-160ms,
			   standard 180-240ms, arrival 280ms, sheet 300ms. */
			animation: {
				'accordion-down': 'accordion-down 0.22s cubic-bezier(0.23, 1, 0.32, 1)',
				'accordion-up': 'accordion-up 0.18s cubic-bezier(0.23, 1, 0.32, 1)',
				'fade-in': 'fade-in 0.22s cubic-bezier(0.23, 1, 0.32, 1)',
				'fade-out': 'fade-out 0.18s cubic-bezier(0.23, 1, 0.32, 1)',
				'scale-in': 'scale-in 0.18s cubic-bezier(0.23, 1, 0.32, 1)',
				'scale-out': 'scale-out 0.15s cubic-bezier(0.23, 1, 0.32, 1)',
				/* Seen on every navigation, so short and small: felt, not watched. */
				/* `backwards`, not `both`: a transform left on the page wrapper
				   after the entrance (even translateY(0)) becomes the containing
				   block of every `position: fixed` inside it, and the profile's
				   pinned action bar would sit at the end of the page. */
				'page-in': 'page-in 0.22s cubic-bezier(0.23, 1, 0.32, 1) backwards',
				pop: 'pop 0.18s cubic-bezier(0.23, 1, 0.32, 1) both',
				'slide-in-right': 'slide-in-right 0.3s cubic-bezier(0.32, 0.72, 0, 1)',
				'slide-out-right': 'slide-out-right 0.25s cubic-bezier(0.32, 0.72, 0, 1)',
				enter: 'fade-in 0.22s cubic-bezier(0.23, 1, 0.32, 1), scale-in 0.18s cubic-bezier(0.23, 1, 0.32, 1)',
				exit: 'fade-out 0.18s cubic-bezier(0.23, 1, 0.32, 1), scale-out 0.15s cubic-bezier(0.23, 1, 0.32, 1)'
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
