/**
 * Vorschau der Bedienung im Editor: Pfeile, Punkte und Pause wie im
 * Frontend, dort setzt sie der Server (CarouselRenderer::controls()).
 */
import { hasIcon, IconSvg } from '../../icons/library';

/**
 * @param {Object} props
 * @param {Object} props.attributes Attribute.
 * @param {number} props.current    Aktuelle Folie.
 * @param {number} props.positions  Anzahl Stellungen (Punkte).
 * @return {Element|null} Vorschau.
 */
export default function Controls( { attributes, current, positions } ) {
	const { showArrows, showDots, autoplay, arrowIcon } = attributes;
	const arrows = showArrows !== false;
	const dots = showDots !== false;
	if ( positions < 2 || ( ! arrows && ! dots && ! autoplay ) ) {
		return null;
	}
	const arrow = ( direction ) => (
		<span className={ `cf65-carousel__arrow is-${ direction }` }>
			{ hasIcon( arrowIcon ) ? (
				<IconSvg name={ arrowIcon } />
			) : (
				<svg viewBox="0 0 24 24" focusable="false">
					<path
						d="m9 5 7 7-7 7"
						fill="none"
						stroke="currentColor"
						strokeWidth="2"
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				</svg>
			) }
		</span>
	);
	return (
		<div className="cf65-carousel__controls" aria-hidden="true">
			{ arrows && arrow( 'prev' ) }
			{ ( dots || autoplay ) && (
				<div className="cf65-carousel__dots">
					{ autoplay && (
						<span className="cf65-carousel__toggle">
							<svg viewBox="0 0 24 24" focusable="false">
								<path
									d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"
									fill="currentColor"
								/>
							</svg>
						</span>
					) }
					{ dots &&
						Array.from( { length: positions }, ( _, index ) => (
							<span
								key={ index }
								className="cf65-carousel__dot"
								aria-current={ index === current }
							/>
						) ) }
				</div>
			) }
			{ arrows && arrow( 'next' ) }
		</div>
	);
}
