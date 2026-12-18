/* Builds the news page from commix's own changelog, so adding a version to doc/CHANGELOG.md is the
   only thing anyone has to do to update it. What a release says beyond its changes, and its name,
   come from data/releases.md; the GitHub releases only lend each entry its link and its author. */

var NEWS_REPO = "https://github.com/commixproject/commix";
var NEWS_CHANGELOG = "https://raw.githubusercontent.com/commixproject/commix/master/doc/CHANGELOG.md";
var NEWS_DESCRIPTIONS = "/data/releases.md";

/* The changelog uses a small subset of Markdown: inline code, links, bold and @mentions. */
function newsInline(text) {
  return commix.escapeHtml(text)
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    /* Only http(s) is matched, and the text has already been escaped above. */
    .replace(/\[([^\]]+)\]\((https?:\/\/[^)"']+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')
    .replace(/@([A-Za-z0-9][A-Za-z0-9-]*)/g, '<a href="https://github.com/$1" target="_blank" rel="noopener noreferrer">@$1</a>');
}

/* Every line is "* Label: what changed". The label is worth pulling out: it is how the changelog
   is scanned. */
function newsEntries(body) {
  var lines = (body || "").split("\n");
  var out = [];

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (line.indexOf("* ") !== 0 && line.indexOf("- ") !== 0) continue;

    var text = line.slice(2).trim();
    var label = "";
    var match = text.match(/^(Added|Fixed|Revised|Removed|Updated|Changed|Improved)\s*:\s*/i);

    if (match) {
      label = match[1];
      text = text.slice(match[0].length);
    }

    out.push(
      '<li>' +
      (label ? '<span class="news-tag news-tag-' + label.toLowerCase() + '">' + label + "</span>" : "") +
      newsInline(text) +
      "</li>"
    );
  }

  return out.join("");
}

/* What a release says ahead of its changes: paragraphs, "* " lines as a list, a "> " line as a note
   set apart from the rest, and a "#" line as a heading. */
function newsIntro(body) {
  var lines = (body || "").split("\n");
  var out = [];
  var para = [];
  var items = [];

  function flush() {
    if (para.length) out.push('<p class="news-intro">' + newsInline(para.join(" ")) + "</p>");
    if (items.length) out.push('<ul class="news-intro-list">' + items.join("") + "</ul>");
    para = [];
    items = [];
  }

  for (var i = 0; i < lines.length; i++) {
    var line = lines[i].trim();
    if (!line) { flush(); continue; }
    if (line.indexOf("* ") === 0 || line.indexOf("- ") === 0) {
      if (para.length) flush();
      items.push("<li>" + newsInline(line.slice(2).trim()) + "</li>");
      continue;
    }
    if (items.length) flush();
    if (line.charAt(0) === ">") {
      flush();
      out.push('<p class="news-note">' + newsInline(line.replace(/^>\s*/, "")) + "</p>");
      continue;
    }
    if (line.charAt(0) === "#") {
      flush();
      out.push('<h3 class="news-subhead">' + newsInline(line.replace(/^#+\s*/, "")) + "</h3>");
      continue;
    }
    para.push(line);
  }
  flush();

  return out.join("");
}

/* One entry per "## Version X (date)" heading; a version with no date yet (e.g. "TBA") is the one
   still in development. */
function newsVersions(text) {
  var parts = (text || "").split(/^## Version /m);
  var out = [];

  for (var i = 1; i < parts.length; i++) {
    var end = parts[i].indexOf("\n");
    var head = (end === -1 ? parts[i] : parts[i].slice(0, end)).match(/^(\S+)\s*\(([^)]*)\)/);
    if (!head) continue;

    out.push({
      version: head[1],
      date: head[2],
      dev: !/^\d{4}-\d{2}-\d{2}$/.test(head[2]),
      body: end === -1 ? "" : parts[i].slice(end + 1)
    });
  }

  return out;
}

/* data/releases.md: a "## 4.2 (Talos)" heading per release - the version, and its name if it has
   one - then, on the lines right under it, an optional "Tagline:" (shown under the title) and
   "Badge:" (beside the date, in place of the one read off the version), and after those what the
   release says ahead of its changes. */
function newsDescriptions(text) {
  var parts = (text || "").split(/^## /m);
  var out = {};

  for (var i = 1; i < parts.length; i++) {
    var lines = parts[i].split("\n");
    var head = lines[0].match(/^(\S+)(?:\s*\(([^)]+)\))?/);
    if (!head) continue;

    var entry = { name: head[2] || "", tagline: "", badge: "" };
    var j = 1;
    for (; j < lines.length; j++) {
      var field = lines[j].match(/^\s*(Tagline|Badge)\s*:\s*(.+)$/i);
      if (!field) break;
      entry[field[1].toLowerCase()] = field[2].trim();
    }
    entry.body = lines.slice(j).join("\n");

    out[head[1]] = entry;
  }

  return out;
}

/* The GitHub release of a version, whose tag is "v4.1" or, for older ones, "v3.0-20191111". */
function newsGithub(releases, version) {
  for (var i = 0; i < releases.length; i++) {
    var tag = commix.version(releases[i]);
    if (tag === version || tag.indexOf(version + "-") === 0) return releases[i];
  }
  return null;
}

/* Who published it, as GitHub reports it. A release made by a token rather than a person has no
   author, so the block is skipped rather than left half-drawn. */
function newsAuthor(author) {
  if (!author || !author.login) return "";

  var src = commix.safeUrl(author.avatar_url);
  var avatar = src === "#" ? "" :
    '<img class="news-avatar" src="' + src + (src.indexOf("?") === -1 ? "?" : "&amp;") +
    's=56" alt="" width="28" height="28" loading="lazy">';

  return (
    '<span class="news-sep" aria-hidden="true">-</span>' +
    '<a class="news-author" href="' + commix.safeUrl(author.html_url) + '" target="_blank" rel="noopener noreferrer">' +
    avatar + "@" + commix.escapeHtml(author.login) + "</a>"
  );
}

/* Every release keeps its changelog folded behind a button, so the page reads as a list of releases. */
function newsChanges(entries) {
  var list = '<ul class="news-changes">' + entries + "</ul>";

  return (
    '<details class="news-changelog">' +
      '<summary class="news-more"><span class="news-show">Show changelog</span><span class="news-hide">Hide changelog</span></summary>' +
      list +
    "</details>"
  );
}

/* What kind of release a version is, read off its number: "4.1" is a major update, "0.4.1b" a minor one.
   A "Badge:" line in data/releases.md takes its place. */
function newsBadge(version, description) {
  if (description && description.badge) return '<span class="news-badge">' + commix.escapeHtml(description.badge) + "</span>";
  if (/^\d+\.\d+\.\d+/.test(version)) return '<span class="news-badge news-badge-minor">Minor update</span>';
  if (/^\d+\.\d+[a-z]*$/i.test(version)) return '<span class="news-badge">Major update</span>';
  return "";
}

function newsRelease(entry, description, release, isLatest) {
  var link = entry.dev ? NEWS_REPO + "/commits/master" : (release ? release.html_url : NEWS_REPO + "/releases");
  var name = description && description.name ? " (" + commix.escapeHtml(description.name) + ")" : "";
  var intro = description ? newsIntro(description.body) : "";
  var entries = newsEntries(entry.body);

  var meta = entry.dev ?
    "Unreleased" +
      '<span class="news-sep" aria-hidden="true">-</span>' +
      '<a href="' + NEWS_REPO + '/commits/master" target="_blank" rel="noopener noreferrer">follow the commits</a>' :
    commix.escapeHtml(commix.formatMonth(entry.date)) +
      (release && release.prerelease ? ' <span class="news-pre">pre-release</span>' : "") +
      (release ? newsAuthor(release.author) : "");

  return (
    '<article class="news-item' + (entry.dev ? " news-item-dev" : (isLatest ? " news-item-latest" : "")) + '">' +
      '<header class="news-head">' +
        '<h2><a href="' + commix.safeUrl(link) + '" target="_blank" rel="noopener noreferrer">' +
          "Commix " + commix.escapeHtml(entry.version) + name +
          (entry.dev ? " In Development" : " Released") + "</a></h2>" +
        (description && description.tagline ? '<p class="news-tagline">' + newsInline(description.tagline) + "</p>" : "") +
        '<p class="news-meta">' +
          newsBadge(entry.version, description) +
          meta +
        "</p>" +
      "</header>" +
      (intro ? '<div class="news-summary">' + intro + "</div>" : "") +
      (entries ? newsChanges(entries) : "") +
    "</article>"
  );
}

/* How many versions each press adds. The page opens on everything up to the newest release, so a
   version in development never pushes it out of sight. */
var NEWS_STEP = 5;

function newsPager(list, button, versions, render, first) {
  var shown = 0;

  function showMore() {
    var next = versions.slice(shown, shown + (shown === 0 ? first : NEWS_STEP));
    list.insertAdjacentHTML("beforeend", next.map(render).join(""));
    shown += next.length;

    var left = versions.length - shown;
    button.hidden = left <= 0;
    if (left > 0) {
      button.textContent = "Show " + Math.min(left, NEWS_STEP) + " older releases";
    }
  }

  button.addEventListener("click", showMore);
  showMore();
}

/* A text file, or "" when it cannot be had: only the changelog is needed for the page to be drawn. */
function newsText(url) {
  return fetch(url)
    .then(function (r) { return r.ok ? r.text() : ""; })
    .catch(function () { return ""; });
}

function loadNews() {
  var list = document.getElementById("news-list");
  if (!list) return;

  var button = document.getElementById("news-more");

  Promise.all([
    newsText(NEWS_CHANGELOG),
    newsText(NEWS_DESCRIPTIONS),
    fetch(commix.api + "/releases?per_page=100")
      .then(function (r) { return r.ok ? r.json() : []; })
      .catch(function () { return []; }),
  ])
    .then(function (results) {
      var versions = newsVersions(results[0]);
      if (!versions.length) throw new Error("empty");

      var descriptions = newsDescriptions(results[1]);
      var releases = results[2] || [];
      var latest = versions.filter(function (v) { return !v.dev; })[0];

      list.innerHTML = "";
      newsPager(list, button, versions, function (v) {
        return newsRelease(v, descriptions[v.version], newsGithub(releases, v.version), v === latest);
      }, Math.max(1, versions.indexOf(latest) + 1));
    })
    .catch(function () {
      if (button) button.hidden = true;
      list.innerHTML =
        '<p class="news-error">The releases could not be loaded just now. They are all on ' +
        '<a href="https://github.com/commixproject/commix/releases" target="_blank" rel="noopener noreferrer">GitHub</a>.</p>';
    });
}

document.addEventListener("DOMContentLoaded", loadNews);
