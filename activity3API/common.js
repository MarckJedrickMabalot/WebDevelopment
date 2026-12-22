const wiki = 'https://dispatch.wiki.gg';
const api = wiki + '/api.php';

var statNames = ['Combat', 'Vigor', 'Mobility', 'Charisma', 'Intellect'];

function findValueElement(box, label) {
  var all = box.querySelectorAll('*');
  for (var i = 0; i < all.length; i++) {
    if (all[i].children.length === 0 && all[i].textContent.trim().toLowerCase() === label.toLowerCase()) {
      return all[i].nextElementSibling || all[i].parentElement.nextElementSibling;
    }
  }
  return null;
}

function getValue(box, label) {
  var el = findValueElement(box, label);
  if (!el) return '';
  return el.textContent.trim();
}

function getTraits(box) {
  var el = findValueElement(box, 'Keywords');
  var html = '';
  if (!el) return html;

  var text = '';
  for (var i = 0; i < el.childNodes.length; i++) {
    if (el.childNodes[i].nodeName === 'BR') {
      text += '|';
    } else {
      text += el.childNodes[i].textContent;
    }
  }

  var parts = text.split('|');
  for (var j = 0; j < parts.length; j++) {
    if (parts[j].trim() !== '') {
      html += '<span class="trait">' + parts[j].trim() + '</span>';
    }
  }
  return html;
}

function getStat(doc, name) {
  var links = doc.querySelectorAll('a');
  for (var i = 0; i < links.length; i++) {
    var href = links[i].getAttribute('href');
    var text = links[i].textContent.trim();
    if (href && href.includes('Attributes#' + name) && text !== '' && !isNaN(text)) {
      return Number(text);
    }
  }
  return 0;
}

function getBox(doc) {
  return doc.querySelector('.druid-container, .infobox, .portable-infobox');
}

function fixSrc(src) {
  if (src.indexOf('//') === 0) return 'https:' + src;
  if (src.charAt(0) === '/') return wiki + src;
  return src;
}

function getBustSrc(box) {
  var img = box.querySelector('img[src*="Hero_Busts"]') || box.querySelector('img');
  return img ? fixSrc(img.getAttribute('src')) : '';
}

function getMugSrc(box, doc) {
  var img = box.querySelector('img[src*="Mugshot"]') || doc.querySelector('img[src*="Mugshot"]');
  return img ? fixSrc(img.getAttribute('src')) : '';
}

const getCategory = async (name) => {
  const response = await fetch(api + '?action=query&list=categorymembers&cmtitle=Category:' + name + '&cmtype=page&cmlimit=500&format=json&origin=*');
  const data = await response.json();
  return data.query.categorymembers;
}

const getTitles = async (list) => {
  var categories = ['Dispatchable_Heroes'];
  if (list == 'all') {
    categories = ['Characters', 'Heroes', 'Dispatchers', 'Brave_Brigade', 'Dispatchable_Heroes'];
  }

  var titles = [];
  var seen = {};
  for (var i = 0; i < categories.length; i++) {
    var members = await getCategory(categories[i]);
    for (var j = 0; j < members.length; j++) {
      if (members[j].ns == 0 && !seen[members[j].title]) {
        seen[members[j].title] = true;
        titles.push(members[j].title);
      }
    }
  }
  titles.sort();
  return titles;
}

function getSection(doc, id) {
  var el = doc.getElementById(id) || doc.getElementById(id.split(' ').join('_'));
  if (!el) return null;
  var heading = el.closest('h1, h2, h3, h4, h5, h6');
  if (!heading) return null;

  var start = heading.parentElement.classList.contains('mw-heading') ? heading.parentElement : heading;
  var level = Number(heading.tagName.charAt(1));

  var html = '';
  var next = start.nextElementSibling;
  while (next) {
    var boundary = null;
    if (next.matches('h1, h2, h3, h4, h5, h6')) {
      boundary = next;
    } else if (next.classList.contains('mw-heading')) {
      boundary = next.querySelector('h1, h2, h3, h4, h5, h6');
    }
    if (boundary && Number(boundary.tagName.charAt(1)) <= level) break;
    html += next.outerHTML;
    next = next.nextElementSibling;
  }
  return new DOMParser().parseFromString(html, 'text/html');
}

const getDoc = async (title) => {
  const response = await fetch(api + '?action=parse&page=' + encodeURIComponent(title) + '&prop=text&redirects=1&format=json&origin=*');
  const data = await response.json();
  if (!data.parse) return null;

  var doc = new DOMParser().parseFromString(data.parse.text['*'], 'text/html');
  var shownTitle = data.parse.title;

  var redirects = data.parse.redirects;
  if (redirects && redirects.length > 0 && redirects[redirects.length - 1].tofragment) {
    doc = getSection(doc, redirects[redirects.length - 1].tofragment);
    if (!doc) return null;
    shownTitle = title;
  }

  return {
    title: shownTitle,
    doc: doc
  };
}
