<?php
/**
 * Minimale Pods-Stubs für PHPStan (nur die genutzten Funktionen und Methoden).
 *
 * @package Cf65\Blocks\Tests
 */

// phpcs:ignoreFile -- Stubs.

class Pods {
	public function valid(): bool {
		return false;
	}

	/** @return bool */
	public function exists() {
		return false;
	}

	/**
	 * @param string|array<string, mixed> $name   Feld oder Parameter.
	 * @param bool|null                   $single Einzelwert.
	 * @return mixed
	 */
	public function display( $name, $single = null ) {
		return null;
	}

	/**
	 * @param string|array<string, mixed> $name   Feld oder Parameter.
	 * @param bool|null                   $single Einzelwert.
	 * @param bool                        $raw    Rohwert.
	 * @return mixed
	 */
	public function field( $name, $single = null, $raw = false ) {
		return null;
	}
}

class PodsAPI {
	/**
	 * @param array<string, mixed>|string|int $params Pod.
	 * @param bool                            $strict Fehler werfen.
	 * @return mixed Pod-Objekt, Array oder false.
	 */
	public function load_pod( $params, $strict = false ) {
		return false;
	}
}

/**
 * @param string|null $type   Pod.
 * @param mixed       $id     Datensatz.
 * @param bool|null   $strict Strikt.
 * @return Pods|false
 */
function pods( $type = null, $id = null, $strict = null ) {
	return false;
}

/**
 * @param string|null $pod    Pod.
 * @param string|null $format Format.
 * @return PodsAPI
 */
function pods_api( $pod = null, $format = null ) {
	return new PodsAPI();
}

/**
 * @param mixed $object Objekt.
 */
function pods_permission( $object ): bool {
	return true;
}
