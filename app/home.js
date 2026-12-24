// Where this project lives. Updates, help pages and links all come from the
// one address in package.json, so a copy of Tobi never points at another's.
const { repository: source } = require("../package.json");
const repository = /github\.com\/([^/]+\/[^/.]+)/.exec(source.url)[1];
const site = "https://github.com/" + repository;
module.exports = {
  repository,
  site,
  guide: (page) => site + "/blob/main/docs/" + page,
};
