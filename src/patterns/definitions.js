/**
 * Block-Patterns (UMSETZPLAN E22): Abschnitte nur aus cf65-Blöcken, mit
 * neutralen Texten und ohne Bilder (Ausnahme: die Beispielseite, siehe
 * all-blocks.js).
 *
 * Quelle der Wahrheit für `patterns/<slug>.html`. Das Markup wird mit den
 * `save()`-Funktionen der Blöcke erzeugt (src/patterns/test/patterns.test.js);
 * nach Änderungen hier: `npm run patterns`.
 *
 * Ein Knoten ist `[ blockName, attributes?, innerBlocks? ]` wie bei
 * InnerBlocks-Templates. `uniqueId` wird pro Pattern fortlaufend vergeben
 * (`<kürzel><nummer>`), damit Stile auch ohne Editor (z. B. im Template über
 * `wp:pattern`) greifen. Fügt jemand ein Pattern zweimal ein, vergibt der
 * Editor für die Kopie neue IDs.
 *
 * Farben: nur `--cf65-base` und `--cf65-contrast`; sie folgen den
 * Theme-Farben (siehe unten), damit die Vorlagen in jedem Theme lesbar sind.
 */

import { ALL_BLOCKS } from './all-blocks';

// Vom Plugin definiert (GlobalStyles::THEME_COLORS): Theme-Farben
// `base`/`contrast`, sonst Blocksy-Palette, sonst Weiss/Dunkelgrau.
const BASE = 'var(--cf65-base)';
const CONTRAST = 'var(--cf65-contrast)';
const SOFT = 'rgba(0, 0, 0, 0.04)';
const LINE = 'rgba(0, 0, 0, 0.12)';

const SECTION = {
	stylePaddingBlock: { desktop: '80px', mobile: '48px' },
};

const d = ( value ) => ( { desktop: value } );

const WIDE_TINTED = {
	align: 'wide',
	stylePaddingInline: { desktop: '48px', mobile: '24px' },
	styleBackgroundColor: SOFT,
	styleBorderRadius: '16px',
};

/**
 * Überschrift mit Untertitel und Einleitung über einem Abschnitt.
 *
 * @param {string} subtitle    Untertitel.
 * @param {string} title       Titel (H2).
 * @param {string} [introText] Einleitung.
 * @return {Array} Knoten.
 */
const intro = ( subtitle, title, introText ) => [
	[ 'cf65/subtitle', { content: subtitle, textAlign: d( 'center' ) } ],
	[ 'cf65/heading', { content: title, level: 2, textAlign: d( 'center' ) } ],
	...( introText
		? [ [ 'cf65/text', { content: introText, textAlign: d( 'center' ) } ] ]
		: [] ),
];

/**
 * Abschnitt: einspaltige Spalten-Gruppe mit Innenabstand als Rahmen.
 *
 * @param {Object} attributes Zusätzliche Attribute der Spalten.
 * @param {Array}  children   Inhalt der Spalte.
 * @return {Array} Knoten.
 */
const section = ( attributes, children ) => [
	'cf65/columns',
	{ ...SECTION, ...attributes },
	[ [ 'cf65/column', {}, children ] ],
];

const iconBox = ( icon, title, text ) => [
	'cf65/icon-box',
	{ textAlign: d( 'center' ) },
	[
		[ 'cf65/icon', { icon, size: d( '48px' ) } ],
		[ 'cf65/heading', { content: title, level: 3 } ],
		[ 'cf65/text', { content: text } ],
	],
];

const teamMember = ( name, role ) => [
	'cf65/team-member',
	{ textAlign: d( 'center' ), photoRadius: '50%' },
	[
		[ 'cf65/image', { alt: '' } ],
		[ 'cf65/heading', { content: name, level: 3 } ],
		[ 'cf65/subtitle', { content: role } ],
		[
			'cf65/text',
			{
				content:
					'Ein, zwei Sätze zur Person: Aufgaben, Erfahrung und was sie antreibt.',
			},
		],
		[
			'cf65/social-buttons',
			{
				justify: d( 'center' ),
				links: [
					{ network: 'linkedin', url: '#' },
					{ network: 'x', url: '#' },
				],
			},
		],
	],
];

const pricingBox = ( name, amount, text, items, featured = false ) => [
	'cf65/pricing-box',
	{
		featured,
		textAlign: d( 'center' ),
		stylePaddingBlock: d( '40px' ),
		stylePaddingInline: d( '32px' ),
		styleBorderWidth: '1px',
		styleBorderStyle: 'solid',
		styleBorderColor: LINE,
		styleBorderRadius: '12px',
	},
	[
		[ 'cf65/heading', { content: name, level: 3 } ],
		[ 'cf65/price', { amount, currency: 'CHF', period: 'pro Monat' } ],
		[ 'cf65/text', { content: text } ],
		[
			'cf65/icon-list',
			{},
			items.map( ( content ) => [ 'cf65/icon-list-item', { content } ] ),
		],
		[
			'cf65/button',
			{
				content: 'Paket wählen',
				url: '#',
				...( featured
					? {}
					: { backgroundColor: SOFT, textColor: 'currentcolor' } ),
			},
		],
	],
];

const testimonial = ( quote, name, role ) => [
	'cf65/testimonial',
	{
		stylePaddingBlock: d( '32px' ),
		stylePaddingInline: d( '32px' ),
		styleBackgroundColor: SOFT,
		styleBorderRadius: '12px',
	},
	[
		[ 'cf65/icon', { icon: 'quote', size: d( '32px' ) } ],
		[ 'cf65/text', { content: quote } ],
		[ 'cf65/image', { alt: '' } ],
		[ 'cf65/text', { content: `<strong>${ name }</strong>` } ],
		[ 'cf65/text', { content: role } ],
	],
];

const numberBox = ( number, title, text ) => [
	'cf65/number-box',
	{ number, countUp: true, textAlign: d( 'center' ) },
	[
		[ 'cf65/heading', { content: title, level: 3 } ],
		[ 'cf65/text', { content: text } ],
	],
];

const timelineItem = ( step, title, text ) => [
	'cf65/timeline-item',
	{},
	[
		[ 'cf65/subtitle', { content: step } ],
		[ 'cf65/heading', { content: title, level: 3 } ],
		[ 'cf65/text', { content: text } ],
	],
];

const faqItem = ( title, text ) => [
	'cf65/accordion-item',
	{ title },
	[ [ 'cf65/text', { content: text } ] ],
];

/**
 * @type {Array<{slug: string, prefix: string, blocks: Array}>}
 */
export const PATTERNS = [
	{ slug: 'all-blocks', prefix: 'pab', blocks: ALL_BLOCKS },
	{
		slug: 'hero',
		prefix: 'phr',
		blocks: [
			[
				'cf65/hero',
				{
					align: 'full',
					minHeight: { desktop: '560px', mobile: '420px' },
					horizontalAlign: d( 'center' ),
					textAlign: d( 'center' ),
					contentWidth: d( '760px' ),
					styleBackgroundColor: CONTRAST,
					textColor: BASE,
				},
				[
					[ 'cf65/subtitle', { content: 'Willkommen' } ],
					[
						'cf65/heading',
						{
							content: 'Eine klare Aussage zu Ihrem Angebot',
							level: 1,
							// Manche Themes (z. B. Blocksy) färben Überschriften
							// fest ein, statt die Textfarbe zu erben.
							textColor: BASE,
						},
					],
					[
						'cf65/text',
						{
							content:
								'Ein bis zwei Sätze, die erklären, was Sie anbieten und warum es sich lohnt, weiterzulesen.',
						},
					],
					[
						'cf65/button',
						{
							content: 'Jetzt anfragen',
							url: '#',
							backgroundColor: BASE,
							textColor: CONTRAST,
						},
					],
				],
			],
		],
	},
	{
		slug: 'features',
		prefix: 'pft',
		blocks: [
			section( { align: 'wide' }, [
				...intro(
					'Leistungen',
					'Was wir für Sie tun',
					'Drei Stärken, die Ihr Angebot auszeichnen.'
				),
				[
					'cf65/feature-grid',
					{ gap: d( '32px' ), styleMarginTop: d( '40px' ) },
					[
						iconBox(
							'zap',
							'Schnell',
							'Kurze Beschreibung der ersten Stärke in ein bis zwei Sätzen.'
						),
						iconBox(
							'shield-check',
							'Zuverlässig',
							'Kurze Beschreibung der zweiten Stärke in ein bis zwei Sätzen.'
						),
						iconBox(
							'heart',
							'Persönlich',
							'Kurze Beschreibung der dritten Stärke in ein bis zwei Sätzen.'
						),
					],
				],
			] ),
		],
	},
	{
		slug: 'feature-split',
		prefix: 'pfs',
		blocks: [
			[
				'cf65/feature',
				{
					...SECTION,
					align: 'wide',
					gap: d( '64px' ),
					verticalAlign: d( 'center' ),
				},
				[
					[
						'cf65/column',
						{},
						[
							[ 'cf65/subtitle', { content: 'Im Detail' } ],
							[
								'cf65/heading',
								{
									content: 'Ein Merkmal ausführlich erklärt',
									level: 2,
								},
							],
							[
								'cf65/text',
								{
									content:
										'Beschreiben Sie hier, wie Ihr Angebot funktioniert und welchen Nutzen es bringt. Zwei bis drei Sätze reichen.',
								},
							],
							[
								'cf65/icon-list',
								{},
								[
									[
										'cf65/icon-list-item',
										{ content: 'Erster Vorteil' },
									],
									[
										'cf65/icon-list-item',
										{ content: 'Zweiter Vorteil' },
									],
									[
										'cf65/icon-list-item',
										{ content: 'Dritter Vorteil' },
									],
								],
							],
							[
								'cf65/button',
								{ content: 'Mehr erfahren', url: '#' },
							],
						],
					],
					[
						'cf65/column',
						{},
						[
							[
								'cf65/icon',
								{
									icon: 'lightbulb',
									textAlign: d( 'center' ),
									size: d( '120px' ),
									shapeType: 'circle',
									shapeColor: SOFT,
									shapePadding: '56px',
								},
							],
						],
					],
				],
			],
		],
	},
	{
		slug: 'call-to-action',
		prefix: 'pct',
		blocks: [
			[
				'cf65/call-to-action',
				{
					align: 'wide',
					layout: 'inline',
					stylePaddingBlock: d( '48px' ),
					stylePaddingInline: { desktop: '48px', mobile: '24px' },
					styleBackgroundColor: CONTRAST,
					textColor: BASE,
					styleBorderRadius: '16px',
				},
				[
					[
						'cf65/heading',
						{
							content: 'Bereit für den nächsten Schritt?',
							level: 2,
							textColor: BASE,
						},
					],
					[
						'cf65/text',
						{
							content:
								'Schreiben Sie uns – wir melden uns innert eines Arbeitstags.',
						},
					],
					[
						'cf65/button',
						{
							content: 'Kontakt aufnehmen',
							url: '#',
							backgroundColor: BASE,
							textColor: CONTRAST,
						},
					],
				],
			],
		],
	},
	{
		slug: 'team',
		prefix: 'ptm',
		blocks: [
			section( { align: 'wide' }, [
				...intro(
					'Team',
					'Die Menschen hinter dem Angebot',
					'Stellen Sie Ihr Team kurz vor.'
				),
				[
					'cf65/feature-grid',
					{ gap: d( '40px' ), styleMarginTop: d( '40px' ) },
					[
						teamMember( 'Vorname Nachname', 'Geschäftsleitung' ),
						teamMember( 'Vorname Nachname', 'Beratung' ),
						teamMember( 'Vorname Nachname', 'Projektleitung' ),
					],
				],
			] ),
		],
	},
	{
		slug: 'pricing',
		prefix: 'ppr',
		blocks: [
			section( { align: 'wide' }, [
				...intro(
					'Preise',
					'Das passende Paket',
					'Transparente Preise, monatlich kündbar.'
				),
				[
					'cf65/feature-grid',
					{
						gap: d( '32px' ),
						verticalAlign: d( 'center' ),
						styleMarginTop: d( '40px' ),
					},
					[
						pricingBox( 'Basis', '19', 'Für den Einstieg.', [
							'Erste Leistung',
							'Zweite Leistung',
							'E-Mail-Support',
						] ),
						pricingBox(
							'Standard',
							'49',
							'Für die meisten Bedürfnisse.',
							[
								'Alles aus Basis',
								'Weitere Leistung',
								'Telefon-Support',
							],
							true
						),
						pricingBox( 'Premium', '99', 'Für hohe Ansprüche.', [
							'Alles aus Standard',
							'Exklusive Leistung',
							'Persönliche Betreuung',
						] ),
					],
				],
			] ),
		],
	},
	{
		slug: 'faq',
		prefix: 'pfq',
		blocks: [
			section( {}, [
				...intro( 'FAQ', 'Häufige Fragen' ),
				[
					'cf65/accordion',
					{ exclusive: true, styleMarginTop: d( '40px' ) },
					[
						faqItem(
							'Wie läuft die Zusammenarbeit ab?',
							'Beantworten Sie hier die Frage in wenigen Sätzen.'
						),
						faqItem(
							'Was kostet das Angebot?',
							'Beantworten Sie hier die Frage in wenigen Sätzen.'
						),
						faqItem(
							'Wie schnell geht es los?',
							'Beantworten Sie hier die Frage in wenigen Sätzen.'
						),
						faqItem(
							'Kann ich jederzeit kündigen?',
							'Beantworten Sie hier die Frage in wenigen Sätzen.'
						),
					],
				],
			] ),
		],
	},
	{
		slug: 'testimonials',
		prefix: 'pts',
		blocks: [
			section( { align: 'wide' }, [
				...intro( 'Stimmen', 'Das sagen unsere Kundinnen und Kunden' ),
				[
					'cf65/feature-grid',
					{ gap: d( '32px' ), styleMarginTop: d( '40px' ) },
					[
						testimonial(
							'Ein kurzes Zitat, das zeigt, was die Zusammenarbeit gebracht hat.',
							'Vorname Nachname',
							'Funktion, Firma'
						),
						testimonial(
							'Ein kurzes Zitat, das zeigt, was die Zusammenarbeit gebracht hat.',
							'Vorname Nachname',
							'Funktion, Firma'
						),
						testimonial(
							'Ein kurzes Zitat, das zeigt, was die Zusammenarbeit gebracht hat.',
							'Vorname Nachname',
							'Funktion, Firma'
						),
					],
				],
			] ),
		],
	},
	{
		slug: 'numbers',
		prefix: 'pnb',
		blocks: [
			section( WIDE_TINTED, [
				[
					'cf65/feature-grid',
					{
						columns: { desktop: '4', tablet: '2', mobile: '1' },
						gap: d( '32px' ),
					},
					[
						numberBox(
							'250+',
							'Projekte',
							'Erfolgreich abgeschlossen'
						),
						numberBox( '98 %', 'Zufriedenheit', 'Laut Umfrage' ),
						numberBox( '15', 'Jahre', 'Erfahrung' ),
						numberBox( '24 h', 'Antwortzeit', 'An Arbeitstagen' ),
					],
				],
			] ),
		],
	},
	{
		slug: 'process',
		prefix: 'pps',
		blocks: [
			section( {}, [
				...intro( 'Ablauf', 'In vier Schritten zum Ziel' ),
				[
					'cf65/timeline',
					{ styleMarginTop: d( '40px' ) },
					[
						timelineItem(
							'Schritt 1',
							'Kennenlernen',
							'Wir besprechen Ihre Ziele und Wünsche.'
						),
						timelineItem(
							'Schritt 2',
							'Konzept',
							'Sie erhalten einen Vorschlag mit Zeitplan und Kosten.'
						),
						timelineItem(
							'Schritt 3',
							'Umsetzung',
							'Wir setzen das Konzept um und halten Sie auf dem Laufenden.'
						),
						timelineItem(
							'Schritt 4',
							'Abschluss',
							'Gemeinsame Abnahme und Übergabe.'
						),
					],
				],
			] ),
		],
	},
	{
		slug: 'contact',
		prefix: 'pcn',
		blocks: [
			[
				'cf65/columns',
				{
					...SECTION,
					align: 'wide',
					gap: d( '64px' ),
					verticalAlign: d( 'center' ),
				},
				[
					[
						'cf65/column',
						{},
						[
							[ 'cf65/subtitle', { content: 'Kontakt' } ],
							[
								'cf65/heading',
								{ content: 'Wir sind für Sie da', level: 2 },
							],
							[
								'cf65/text',
								{
									content:
										'Rufen Sie an, schreiben Sie uns oder besuchen Sie uns vor Ort.',
								},
							],
							[
								'cf65/social-buttons',
								{
									links: [
										{ network: 'linkedin', url: '#' },
										{ network: 'instagram', url: '#' },
										{ network: 'facebook', url: '#' },
									],
								},
							],
						],
					],
					[
						'cf65/column',
						{},
						[
							[
								'cf65/icon-label',
								{
									icon: 'phone',
									content:
										'<a href="tel:+41000000000">+41 00 000 00 00</a>',
								},
							],
							[
								'cf65/icon-label',
								{
									icon: 'mail',
									content:
										'<a href="mailto:info@example.com">info@example.com</a>',
								},
							],
							[
								'cf65/icon-label',
								{
									icon: 'map-pin',
									content: 'Musterstrasse 1, 0000 Musterort',
								},
							],
							[
								'cf65/icon-label',
								{
									icon: 'clock',
									content: 'Montag bis Freitag, 8–17 Uhr',
								},
							],
						],
					],
				],
			],
		],
	},
	{
		slug: 'blog',
		prefix: 'pbl',
		blocks: [
			section( { align: 'wide' }, [
				...intro( 'Blog', 'Neueste Beiträge' ),
				[
					'cf65/posts',
					{
						perPage: 3,
						excludeCurrent: true,
						styleMarginTop: d( '40px' ),
					},
				],
			] ),
		],
	},
];
