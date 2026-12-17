import Vector from "@lib/Vector.js";

/**
 * An axis-aligned rectangle. (x, y) is the top-left corner, matching
 * canvas fillRect/strokeRect.
 */
export default class Rectangle {
	/**
	 * @param {number} x Left edge.
	 * @param {number} y Top edge.
	 * @param {number} width
	 * @param {number} height
	 */
	constructor(x = 0, y = 0, width = 0, height = 0) {
		this.x = x;
		this.y = y;
		this.width = width;
		this.height = height;
	}

	/**
	 * Builds a rectangle from its center point, like Matter's Bodies.rectangle.
	 *
	 * @param {number} centerX
	 * @param {number} centerY
	 * @param {number} width
	 * @param {number} height
	 * @returns {Rectangle}
	 */
	static fromCenter(centerX, centerY, width, height) {
		return new Rectangle(
			centerX - width * 0.5,
			centerY - height * 0.5,
			width,
			height,
		);
	}

	// Edges

	/** Returns the x-coordinate of the left edge. */
	get left() {
		return this.x;
	}

	/** Returns the x-coordinate of the right edge. */
	get right() {
		return this.x + this.width;
	}

	/** Returns the y-coordinate of the top edge. */
	get top() {
		return this.y;
	}

	/** Returns the y-coordinate of the bottom edge. */
	get bottom() {
		return this.y + this.height;
	}

	// Center

	/** Returns the x-coordinate of the centre. */
	get centerX() {
		return this.x + this.width * 0.5;
	}

	/** Returns the y-coordinate of the centre. */
	get centerY() {
		return this.y + this.height * 0.5;
	}

	/** @returns {Vector} */
	getCenter() {
		return new Vector(this.centerX, this.centerY);
	}

	// Corners

	/** @returns {Vector} */
	getTopLeft() {
		return new Vector(this.left, this.top);
	}

	/** @returns {Vector} */
	getTopRight() {
		return new Vector(this.right, this.top);
	}

	/** @returns {Vector} */
	getBottomLeft() {
		return new Vector(this.left, this.bottom);
	}

	/** @returns {Vector} */
	getBottomRight() {
		return new Vector(this.right, this.bottom);
	}

	/**
	 * All four corners, clockwise from the top-left.
	 *
	 * @returns {Vector[]}
	 */
	getCorners() {
		return [
			this.getTopLeft(),
			this.getTopRight(),
			this.getBottomRight(),
			this.getBottomLeft(),
		];
	}

	// Geometry

	/** Returns the area in square pixels. */
	get area() {
		return this.width * this.height;
	}

	/**
	 * @param {number} x
	 * @param {number} y
	 * @returns {boolean} True if the point is inside or on the edge.
	 */
	containsPoint(x, y) {
		return (
			x >= this.left && x <= this.right && y >= this.top && y <= this.bottom
		);
	}

	/**
	 * The point on or inside the rectangle nearest to (x, y).
	 * If (x, y) is already inside, it is returned unchanged.
	 *
	 * @param {number} x
	 * @param {number} y
	 * @returns {Vector}
	 */
	closestPoint(x, y) {
		return new Vector(
			Math.min(Math.max(x, this.left), this.right),
			Math.min(Math.max(y, this.top), this.bottom),
		);
	}

	/**
	 * Distance from (x, y) to the rectangle. 0 if the point is inside.
	 *
	 * @param {number} x
	 * @param {number} y
	 * @returns {number}
	 */
	distanceTo(x, y) {
		const closest = this.closestPoint(x, y);
		return Math.hypot(x - closest.x, y - closest.y);
	}

	/**
	 * @param {Rectangle} other
	 * @returns {boolean} True if the two rectangles overlap (touching counts).
	 */
	intersects(other) {
		return (
			this.left <= other.right &&
			this.right >= other.left &&
			this.top <= other.bottom &&
			this.bottom >= other.top
		);
	}

	/**
	 * A new rectangle grown by `amount` on every side (shrinks if negative).
	 *
	 * @param {number} amount
	 * @returns {Rectangle}
	 */
	expand(amount) {
		return new Rectangle(
			this.x - amount,
			this.y - amount,
			this.width + amount * 2,
			this.height + amount * 2,
		);
	}

	/** @returns {Rectangle} */
	clone() {
		return new Rectangle(this.x, this.y, this.width, this.height);
	}

	/**
	 * @param {CanvasRenderingContext2D} context
	 * @param {string} [color="blue"]
	 * @param {boolean} [filled=true]
	 */
	render(context, color = "blue", filled = true) {
		if (filled) {
			context.fillStyle = color;
			context.fillRect(this.x, this.y, this.width, this.height);
		} else {
			context.strokeStyle = color;
			context.strokeRect(this.x, this.y, this.width, this.height);
		}
	}
}
