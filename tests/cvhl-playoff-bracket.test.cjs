const assert = require("node:assert/strict");
const fs = require("node:fs");
const test = require("node:test");
const vm = require("node:vm");

const page = fs.readFileSync("CVHL/index.html", "utf8");
const bracketCode = page.slice(page.indexOf("function bracketRoundsFor("), page.indexOf("let gameLogData"));
const cols = ["Side", "Round", "Series", "Slot", "Seed", "Team", "Wins", "Logo URL", "Status"];

function render(rows) {
  const target = { innerHTML: "" };
  const context = vm.createContext({
    document: { getElementById: () => target },
    getIndexMap: headings => Object.fromEntries(headings.map((heading, index) => [heading, index])),
    escapeHtml: String,
    displayTeamName: String,
    nameToAbbr: name => name.slice(0, 3).toUpperCase(),
    teamLogoImg: () => "",
  });
  vm.runInContext(bracketCode, context);
  context.renderPlayoffBracket({ cols, rows }, {});
  return target.innerHTML;
}

function series(side, round, id, top = "", bottom = "") {
  return [[side, round, id, "Top", "", top], [side, round, id, "Bottom", "", bottom]];
}

test("CVHL league bracket includes all seven series in round order", () => {
  const html = render([
    ...series("League", "Quarterfinals", "L1", "Seattle Kraken", "Dallas Stars"),
    ...series("League", "Quarterfinals", "L2", "LA Kings", "Detroit Red Wings"),
    ...series("League", "Quarterfinals", "L3", "Utah Mammoth", "Boston Bruins"),
    ...series("League", "Quarterfinals", "L4", "New York Rangers", "Buffalo Sabres"),
    ...series("League", "Semifinals", "L5"),
    ...series("League", "Semifinals", "L6"),
    ...series("League", "Final", "L7"),
  ]);
  assert.match(html, /bracket-side league/);
  assert.deepEqual([...html.matchAll(/bracket-round-title">(.*?)</g)].map(match => match[1]),
    ["Quarterfinals", "Semifinals", "Final"]);
  assert.equal((html.match(/class="bracket-matchup"/g) || []).length, 7);
  assert.match(html, /Seattle Kraken/);
  assert.match(html, /Buffalo Sabres/);
});

test("division brackets still include both sides and the championship", () => {
  const html = render([
    ...series("East", "Semifinals", "E1", "East One", "East Two"),
    ...series("West", "Semifinals", "W1", "West One", "West Two"),
    ...series("Finals", "Final", "F1", "East Winner", "West Winner"),
  ]);
  assert.match(html, /bracket-side east/);
  assert.match(html, /bracket-side west/);
  assert.match(html, /bracket-finals-label">CHAMPIONS/);
  assert.equal((html.match(/class="bracket-matchup"/g) || []).length, 3);
});
