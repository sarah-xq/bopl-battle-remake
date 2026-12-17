export const PLAYER_COLOURS = [
	{ name: "Red", hex: "#ed414e" },
	{ name: "Blue", hex: "#3a86ff" },
	{ name: "Pink", hex: "#ff75c2" },
	{ name: "White", hex: "#f4f4f4" },
	{ name: "Orange", hex: "#ff982b" },
	{ name: "Black", hex: "#292830" },
];

/** @type {WeakMap<HTMLImageElement, Map<string, HTMLImageElement | HTMLCanvasElement>>} */
const recolouredImages = new WeakMap();

/**
 * Replaces the green pigment in the art while preserving shading, alpha and
 * neutral details such as eyes and outlines. Each source and colour is cached.
 * @param {HTMLImageElement} image Loaded sprite sheet or effect.
 * @param {string} colour Player's six-digit hex colour.
 * @returns {HTMLImageElement | HTMLCanvasElement}
 */
export function recolourPlayerImage(image, colour) {
	if (!image.naturalWidth || !image.naturalHeight) {
		return image;
	}

	let variants = recolouredImages.get(image);
	if (!variants) {
		variants = new Map();
		recolouredImages.set(image, variants);
	}
	const cached = variants.get(colour);
	if (cached) {
		return cached;
	}

	const canvas = document.createElement("canvas");
	canvas.width = image.naturalWidth;
	canvas.height = image.naturalHeight;
	const context = canvas.getContext("2d");
	if (!context) {
		return image;
	}

	context.drawImage(image, 0, 0);

	try {
		const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
		const red = Number.parseInt(colour.slice(1, 3), 16) / 255;
		const green = Number.parseInt(colour.slice(3, 5), 16) / 255;
		const blue = Number.parseInt(colour.slice(5, 7), 16) / 255;
		const { data } = pixels;
		for (let i = 0; i < data.length; i += 4) {
			const pigment = data[i + 1] - Math.max(data[i], data[i + 2]);
			if (pigment > 0 && data[i + 3] > 0) {
				data[i] += pigment * red;
				data[i + 1] += pigment * (green - 1);
				data[i + 2] += pigment * blue;
			}
		}
		context.putImageData(pixels, 0, 0);
	} catch {
		// Some browsers block reading canvas pixels; keep the original art.
		variants.set(colour, image);
		return image;
	}

	variants.set(colour, canvas);
	return canvas;
}
