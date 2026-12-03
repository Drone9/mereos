export const ensureMereosGlobal = () => {
	if (!window.mereos || window.mereos instanceof Node) {
		window.mereos = {};
	}
	return window.mereos;
};
