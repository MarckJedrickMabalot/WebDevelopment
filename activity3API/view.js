const queryString = window.location.search;
const urlParams = new URLSearchParams(queryString);
const fileTitle = urlParams.get('title');
var list = urlParams.get('list');
var page = urlParams.get('page');
var q = urlParams.get('q');

list = list == 'all' ? 'all' : 'heroes';
q = q == null ? '' : q;
var back = q == '' ? 'list=' + list : 'q=' + encodeURIComponent(q);
page = page == null ? 1 : page;

var infoList = [['Real name', 'Name'], ['Status', 'Status'], ['Species', 'Species'], ['Age', 'Age'], ['Height', 'Height'],
  ['Occupation', 'Occupation'], ['Affiliation', 'Affiliation'], ['Birthplace', 'Birthplace'], ['Abilities', 'Abilities'],
  ['Power', 'Powers'], ['Bio', 'Bio'], ['Crimes', 'Crimes'], ['Voiced by', 'Voice']];

var elBacklink = document.getElementById("backlink");
var elMessage = document.getElementById("message");
var elLoadingBox = document.getElementById("loadingBox");
var elLoadingText = document.getElementById("loadingText");
var elLoadingBar = document.getElementById("loadingBar");
var elResult = document.getElementById("result");
var elDossierCol = document.getElementById("dossierCol");
var elStatCol = document.getElementById("statCol");
var elBustWrap = document.getElementById("bustWrap");
var elBust = document.getElementById("bust");
var elMug = document.getElementById("mug");
var elName = document.getElementById("name");
var elAka = document.getElementById("aka");
var elTraits = document.getElementById("traits");
var elInfo = document.getElementById("info");
var elStats = document.getElementById("stats");
var elLink = document.getElementById("wikiLink");

elBacklink.href = "index.html?" + back + "&page=" + page + "#listTop";

function setLoading(percent, text) {
  elLoadingBar.style.width = percent + '%';
  elLoadingText.innerHTML = text;
}

function showMessage(text) {
  elLoadingBox.style.display = 'none';
  elResult.style.display = 'none';
  elMessage.innerHTML = '<div class="err">' + text + '</div>';
}

function showCharacter(title, doc) {
  var box = getBox(doc);

  var vals = [];
  var total = 0;
  for (var i = 0; i < statNames.length; i++) {
    vals[i] = getStat(doc, statNames[i]);
    total = total + vals[i];
  }
  if (box === null && total === 0) return false;
  if (box === null) box = doc;

  var aka = getValue(box, 'Aliases').split(',')[0].trim();
  elName.innerHTML = title;
  elAka.innerHTML = aka ? 'AKA ' + aka : '';
  elTraits.innerHTML = getTraits(box);

  var bust = getBustSrc(box);
  if (bust != '') {
    elBust.src = bust;
    elBust.alt = title;
    elBustWrap.style.display = 'flex';
  } else {
    elBustWrap.style.display = 'none';
  }

  var mug = getMugSrc(box, doc);
  if (mug != '') {
    elMug.src = mug;
    elMug.alt = 'Mugshot of ' + title;
    elMug.style.display = 'block';
  } else {
    elMug.style.display = 'none';
  }

  var info = '';
  for (var j = 0; j < infoList.length; j++) {
    var value = getValue(box, infoList[j][1]);
    if (value !== '') {
      info += '<div class="label">' + infoList[j][0] + '</div><div class="value">' + value + '</div>';
    }
  }
  elInfo.innerHTML = info;

  if (total === 0 && info === '' && aka === '') return false;

  if (total === 0) {
    elStatCol.style.display = 'none';
    elDossierCol.className = 'col-12';
  } else {
    var stats = '';
    for (var k = 0; k < statNames.length; k++) {
      stats += '<div class="statrow"><span>' + statNames[k] + '</span><span>' + vals[k] + '</span></div>';
      stats += '<div class="progress mb-2"><div class="progress-bar" style="width: ' + (vals[k] * 10) + '%"></div></div>';
    }
    stats += '<div class="statrow fw-bold"><span>Total</span><span>' + total + '</span></div>';
    elStats.innerHTML = stats;
    elStatCol.style.display = 'block';
    elDossierCol.className = 'col-lg-7';
  }

  var pageUrl = wiki + '/wiki/' + title.split(' ').join('_');
  elLink.onclick = function () { window.open(pageUrl); };
  return true;
}

const getCharacter = async (title) => {
  setLoading(30, 'Opening file...');

  try {
    const result = await getDoc(title);
    setLoading(80, 'Reading file...');

    if (!result) {
      showMessage('No file found for that name. Go back to the list and pick another one.');
      return;
    }

    document.title = result.title + ' | SDN Dispatch Dossier';
    if (showCharacter(result.title, result.doc)) {
      setLoading(100, 'File ready');
      elLoadingBox.style.display = 'none';
      elResult.style.display = 'block';
    } else {
      showMessage('"' + result.title + '" is not a character file. Go back to the list and pick one.');
    }
  } catch (e) {
    showMessage('Could not reach the Dispatch Wiki. Check your connection and try again.');
    console.error(e);
  }
}

if (fileTitle != null) {
  getCharacter(fileTitle);
} else {
  showMessage('No file selected. Go back to the list and pick a character.');
}
