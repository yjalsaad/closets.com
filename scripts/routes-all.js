/* The route table of the build: src/seo/routes.js plus the Bloom catalogue addresses, which the site itself loads only with the Bloom page. */
const routes = require('../src/seo/routes');
routes.registerPages(require('../src/bloom/catalogue').pages);
module.exports = routes;
