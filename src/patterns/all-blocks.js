/**
 * Beispielseite mit allen Blöcken: je Abschnitt eine Gruppe verwandter
 * Blöcke, oben ein Inhaltsverzeichnis. Dass wirklich jeder Block vorkommt,
 * prüft src/patterns/test/patterns.test.js.
 */

/** Platzhalter für `assets/example/`; `Patterns::content()` setzt die Adresse ein. */
export const ASSETS = 'https://cf65-blocks.invalid/example/';

const SOFT = 'rgba(0, 0, 0, 0.04)';
const LINE = 'rgba(0, 0, 0, 0.12)';

const d = ( value ) => ( { desktop: value } );
const text = ( content, attributes ) => [
	'cf65/text',
	{ content, ...attributes },
];
const title = ( content, attributes ) => [
	'cf65/heading',
	{ content, level: 3, ...attributes },
];
const button = ( content, attributes ) => [
	'cf65/button',
	{ content, url: '#', ...attributes },
];
// * Alle Bilder sind 1200 × 800, nur das Porträt ist quadratisch.
const picture = ( name, alt = '', attributes ) => [
	'cf65/image',
	{
		url: `${ ASSETS }${ name }.svg`,
		alt,
		width: name === 'person' ? 800 : 1200,
		height: 800,
		...attributes,
	},
];
const grid = ( columns, children, attributes ) => [
	'cf65/feature-grid',
	{
		columns: { desktop: String( columns ), tablet: '2', mobile: '1' },
		gap: d( '32px' ),
		...attributes,
	},
	children,
];
const columns = ( ...inner ) => [
	'cf65/columns',
	{ gap: { desktop: '48px', mobile: '32px' } },
	inner.map( ( children ) => [
		'cf65/column',
		{ innerGap: d( '16px' ) },
		children,
	] ),
];

const BOX = {
	stylePaddingBlock: d( '32px' ),
	stylePaddingInline: d( '32px' ),
	styleBackgroundColor: SOFT,
	styleBorderRadius: '12px',
};

/**
 * Abschnitt mit Überschrift und kurzer Erklärung.
 *
 * @param {string} name     Überschrift.
 * @param {string} lead     Erklärung.
 * @param {Array}  children Blöcke.
 * @return {Array} Knoten.
 */
const section = ( name, lead, children ) => [
	'cf65/columns',
	{
		align: 'wide',
		stylePaddingBlock: { desktop: '56px', mobile: '36px' },
	},
	[
		[
			'cf65/column',
			{ innerGap: d( '28px' ) },
			[
				[ 'cf65/heading', { content: name, level: 2 } ],
				text( lead ),
				...children,
			],
		],
	],
];

export const ALL_BLOCKS = [
	[
		'cf65/hero',
		{
			align: 'full',
			minHeight: { desktop: '480px', mobile: '360px' },
			horizontalAlign: d( 'center' ),
			textAlign: d( 'center' ),
			contentWidth: d( '760px' ),
			styleBackgroundColor: 'var(--cf65-contrast)',
			textColor: 'var(--cf65-base)',
		},
		[
			[ 'cf65/subtitle', { content: 'Beispielseite' } ],
			title( 'Alle Blöcke auf einen Blick', {
				level: 2,
				textColor: 'var(--cf65-base)',
			} ),
			text(
				'Jeder Block einmal mit Beispielinhalt. Kopieren Sie, was Sie brauchen, und löschen Sie den Rest.'
			),
		],
	],
	[
		'cf65/separator',
		{
			align: 'full',
			design: 'wave',
			flipY: true,
			color: 'var(--cf65-contrast)',
			height: { desktop: '80px', mobile: '40px' },
			styleMarginTop: d( '0' ),
		},
	],
	[
		'cf65/table-of-contents',
		{ title: 'Auf dieser Seite', minLevel: 2, maxLevel: 2 },
	],

	section(
		'Texte',
		'Überschrift, Untertitel, Text, Zitat und ein Text zum Aufklappen.',
		[
			columns(
				[
					[ 'cf65/subtitle', { content: 'Untertitel' } ],
					title( 'Überschrift der dritten Ebene' ),
					text(
						'Ein Absatz mit <strong>fettem</strong> und <em>kursivem</em> Text sowie einem <a href="#">Link</a>.'
					),
				],
				[
					[
						'cf65/blockquote',
						{
							content: 'Ein Satz, der hängen bleibt.',
							citation: 'Vorname Nachname, Firma',
						},
					],
				]
			),
			[
				'cf65/expand',
				{
					moreLabel: 'Mehr anzeigen',
					lessLabel: 'Weniger anzeigen',
					collapsedHeight: d( '5em' ),
				},
				[
					text(
						'Lange Texte zeigt dieser Block zuerst nur gekürzt. Der Anfang ist sichtbar, der Rest klappt auf Wunsch auf. So bleibt eine Seite übersichtlich, und wer mehr wissen will, liest weiter.'
					),
					text(
						'Auch andere Blöcke lassen sich hier einsetzen, etwa Listen, Bilder oder Buttons. Ohne JavaScript ist der ganze Inhalt zu sehen.'
					),
				],
			],
		]
	),

	section(
		'Buttons und Icons',
		'Einzeln, als Gruppe, als Liste und mit Links zu Netzwerken.',
		[
			columns(
				[
					title( 'Buttons' ),
					button( 'Einzelner Button', {
						icon: 'arrow-right',
						iconPosition: 'row-reverse',
					} ),
					[
						'cf65/button-group',
						{},
						[
							button( 'Erster Button' ),
							button( 'Zweiter Button', {
								backgroundColor: SOFT,
								textColor: 'currentcolor',
							} ),
						],
					],
					[
						'cf65/icon-button',
						{ icon: 'heart', label: 'Merken', url: '#' },
					],
				],
				[
					title( 'Icons' ),
					[ 'cf65/icon', { icon: 'lightbulb', size: d( '56px' ) } ],
					[
						'cf65/icon-label',
						{ icon: 'phone', content: '+41 00 000 00 00' },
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
				[
					title( 'Icon-Liste' ),
					[
						'cf65/icon-list',
						{},
						[
							'Erster Punkt',
							'Zweiter Punkt',
							'Dritter Punkt',
						].map( ( content ) => [
							'cf65/icon-list-item',
							{ content },
						] ),
					],
				]
			),
		]
	),

	section(
		'Bilder, Video und Karte',
		'Video und Landkarte laden erst nach einem Klick etwas von anderen Anbietern.',
		[
			columns(
				[
					picture( 'landscape', 'Hügel im Abendlicht', {
						caption: 'Bild mit Legende und Lightbox',
						lightbox: true,
						borderRadius: '12px',
					} ),
				],
				[
					[
						'cf65/image-box',
						{
							styleBackgroundImage: {
								url: `${ ASSETS }lake.svg`,
							},
							styleBorderRadius: '12px',
							minHeight: d( '320px' ),
						},
						[
							title( 'Bild-Box', { textColor: '#ffffff' } ),
							text( 'Text auf einem Bild.' ),
						],
					],
				]
			),
			columns(
				[
					[
						'cf65/video-popup',
						{
							videoUrl:
								'https://www.youtube.com/watch?v=aqz-KE-bpKQ',
							imageUrl: `${ ASSETS }forest.svg`,
							width: 1200,
							height: 800,
							label: 'Video abspielen: Big Buck Bunny',
							aspectRatio: '16/9',
							borderRadius: '12px',
						},
					],
				],
				[
					[
						'cf65/map',
						{
							lat: 46.94809,
							lng: 7.44744,
							zoom: 15,
							address: 'Musterstrasse 1\n3000 Bern',
							linkText: 'Auf OpenStreetMap öffnen',
							height: d( '320px' ),
						},
					],
				]
			),
		]
	),

	section(
		'Boxen',
		'Karten, Hinweise und Boxen für Leistungen, Zahlen und Preise.',
		[
			grid( 3, [
				[
					'cf65/card',
					{ ...BOX },
					[
						picture( 'lake', 'Bergsee', { borderRadius: '8px' } ),
						title( 'Karte' ),
						text( 'Bild, Titel, Text und Button.' ),
						button( 'Mehr erfahren' ),
					],
				],
				[
					'cf65/icon-box',
					{ ...BOX, textAlign: d( 'center' ) },
					[
						[
							'cf65/icon',
							{ icon: 'shield-check', size: d( '48px' ) },
						],
						title( 'Icon-Box' ),
						text( 'Eine Stärke in ein bis zwei Sätzen.' ),
					],
				],
				[
					'cf65/number-box',
					{
						...BOX,
						number: '250+',
						countUp: true,
						textAlign: d( 'center' ),
					},
					[
						title( 'Zahlen-Box' ),
						text( 'Eine Kennzahl mit Erklärung.' ),
					],
				],
			] ),
			[
				'cf65/feature',
				{ gap: d( '48px' ), verticalAlign: d( 'center' ) },
				[
					[
						'cf65/column',
						{},
						[
							picture( 'forest', 'Wald im Nebel', {
								borderRadius: '12px',
							} ),
						],
					],
					[
						'cf65/column',
						{},
						[
							title( 'Feature' ),
							text(
								'Bild und Text nebeneinander. Auf dem Handy stehen sie untereinander.'
							),
							button( 'Ansehen' ),
						],
					],
				],
			],
			columns(
				[
					[
						'cf65/pricing-box',
						{
							textAlign: d( 'center' ),
							stylePaddingBlock: d( '40px' ),
							stylePaddingInline: d( '32px' ),
							styleBorderWidth: '1px',
							styleBorderStyle: 'solid',
							styleBorderColor: LINE,
							styleBorderRadius: '12px',
						},
						[
							title( 'Preis-Box' ),
							[
								'cf65/price',
								{
									amount: '49',
									currency: 'CHF',
									period: 'pro Monat',
								},
							],
							text( 'Für wen sich dieses Paket eignet.' ),
							button( 'Paket wählen' ),
						],
					],
				],
				[
					[
						'cf65/notification',
						{},
						[ text( 'Ein Hinweis mit Icon.' ) ],
					],
					[
						'cf65/notification',
						{
							type: 'success',
							icon: 'check',
							dismissible: true,
							closeLabel: 'Hinweis schliessen',
						},
						[ text( 'Diesen Hinweis kann man schliessen.' ) ],
					],
				]
			),
			[
				'cf65/call-to-action',
				{
					layout: 'inline',
					stylePaddingBlock: d( '40px' ),
					stylePaddingInline: { desktop: '40px', mobile: '24px' },
					styleBackgroundColor: SOFT,
					styleBorderRadius: '16px',
				},
				[
					title( 'Call to Action' ),
					text( 'Ein Satz, der zum Handeln auffordert.' ),
					button( 'Jetzt anfragen' ),
				],
			],
		]
	),

	section( 'Menschen', 'Team und Kundenstimmen.', [
		columns(
			[
				[
					'cf65/team-member',
					{ textAlign: d( 'center' ), photoRadius: '50%' },
					[
						picture( 'person', 'Porträt' ),
						title( 'Vorname Nachname' ),
						[ 'cf65/subtitle', { content: 'Geschäftsleitung' } ],
						text( 'Ein, zwei Sätze zur Person.' ),
					],
				],
			],
			[
				[
					'cf65/testimonial',
					{ ...BOX },
					[
						[ 'cf65/icon', { icon: 'quote', size: d( '32px' ) } ],
						text(
							'Ein kurzes Zitat, das zeigt, was die Zusammenarbeit gebracht hat.'
						),
						picture( 'person' ),
						text( '<strong>Vorname Nachname</strong>' ),
						text( 'Funktion, Firma' ),
					],
				],
			]
		),
	] ),

	section(
		'Zahlen und Fortschritt',
		'Zahlen zählen hoch und Balken füllen sich, sobald sie sichtbar sind.',
		[
			columns(
				[
					title( 'Count Up' ),
					[
						'cf65/count-up',
						{ number: '1’200+', numberSize: d( '48px' ) },
					],
				],
				[
					title( 'Fortschritt' ),
					[ 'cf65/progress-bar', { label: 'Planung', value: 90 } ],
					[ 'cf65/progress-bar', { label: 'Umsetzung', value: 60 } ],
				],
				[
					[
						'cf65/progress-circle',
						{ label: 'Zufriedenheit', value: 92 },
					],
				]
			),
			[ 'cf65/countdown', { date: '2035-01-01T00:00:00' } ],
		]
	),

	section(
		'Aufklappen, blättern, scrollen',
		'Viel Inhalt auf wenig Platz, auch mit der Tastatur bedienbar.',
		[
			columns(
				[
					title( 'Accordion' ),
					[
						'cf65/accordion',
						{ titleLevel: 4 },
						[
							[ 'Erste Frage', 'Antwort auf die erste Frage.' ],
							[ 'Zweite Frage', 'Antwort auf die zweite Frage.' ],
						].map( ( [ name, answer ], index ) => [
							'cf65/accordion-item',
							{
								title: name,
								level: 4,
								open: index === 0 || undefined,
							},
							[ text( answer ) ],
						] ),
					],
				],
				[
					title( 'Tabs' ),
					[
						'cf65/tabs',
						{ titleLevel: 4 },
						[
							[ 'Übersicht', 'Inhalt des ersten Tabs.' ],
							[ 'Details', 'Inhalt des zweiten Tabs.' ],
						].map( ( [ name, content ] ) => [
							'cf65/tab',
							{ title: name, level: 4 },
							[ text( content ) ],
						] ),
					],
				]
			),
			title( 'Carousel' ),
			[
				'cf65/carousel',
				{ label: 'Bilder zum Blättern' },
				[ 'landscape', 'lake', 'forest' ].map( ( name ) => [
					'cf65/carousel-slide',
					{},
					[
						picture( name, '', {
							imageWidth: d( '100%' ),
							aspectRatio: d( '21/9' ),
							objectFit: 'cover',
							borderRadius: '12px',
						} ),
					],
				] ),
			],
			title( 'Horizontal Scroller' ),
			[
				'cf65/horizontal-scroller',
				{
					label: 'Karten zum Scrollen',
					itemWidth: { desktop: '300px', mobile: '80%' },
				},
				[
					'Erste Karte',
					'Zweite Karte',
					'Dritte Karte',
					'Vierte Karte',
					'Fünfte Karte',
				].map( ( name ) => [
					'cf65/card',
					{ ...BOX },
					[ title( name ), text( 'Zur Seite scrollen.' ) ],
				] ),
			],
			title( 'Zeitleiste' ),
			[
				'cf65/timeline',
				{},
				[
					[ 'Schritt 1', 'Kennenlernen' ],
					[ 'Schritt 2', 'Umsetzung' ],
				].map( ( [ step, name ] ) => [
					'cf65/timeline-item',
					{},
					[
						[ 'cf65/subtitle', { content: step } ],
						title( name, { level: 4 } ),
						text( 'Was in diesem Schritt geschieht.' ),
					],
				] ),
			],
		]
	),

	section(
		'Aufteilung',
		'Spalten teilen den Platz auf. Trennlinie, Abstandhalter und Trenner gliedern die Seite.',
		[
			columns(
				[ text( 'Erste Spalte' ) ],
				[ text( 'Zweite Spalte' ) ],
				[ text( 'Dritte Spalte' ) ]
			),
			[ 'cf65/divider', {} ],
			[ 'cf65/spacer', { height: d( '24px' ) } ],
			[
				'cf65/separator',
				{ design: 'slant', color: SOFT, height: d( '60px' ) },
			],
		]
	),

	section( 'Beiträge', 'Die neuesten Beiträge der Website.', [
		[
			'cf65/posts',
			{ perPage: 3, excludeCurrent: true, buttonText: 'Weiterlesen' },
		],
	] ),
];
