const queryString = window.location.search;
const urlParams = new URLSearchParams(queryString);
var list = urlParams.get('list');
var page = urlParams.get('page');
var q = urlParams.get('q');

list = list == 'all' ? 'all' : 'heroes';
q = q == null ? '' : q.trim();
var back = q == '' ? 'list=' + list : 'q=' + encodeURIComponent(q);
page = page == null ? 1 : Number(page);
if (isNaN(page) || page < 1) page = 1;

var perPageLoad = 12;
var titles = [];
var lastPage = 1;
var loadId = 0;

var elSearch = document.getElementById("searchInput");
var elMessage = document.getElementById("message");
var elParent = document.getElementById("parent");
var elCount = document.getElementById("count");
var elListTitle = document.getElementById("listTitle");
var elTabHeroes = document.getElementById("tabHeroes");
var elTabAll = document.getElementById("tabAll");
var elLoadingBox = document.getElementById("loadingBox");
var elLoadingText = document.getElementById("loadingText");
var elLoadingBar = document.getElementById("loadingBar");
var elCurrentPages = document.getElementsByClassName("currentPage");

if (q != '') {
  elSearch.value = q;
  elListTitle.innerHTML = 'Search results';
} else if (list == 'all') {
  elTabAll.className = 'tab active';
} else {
  elTabHeroes.className = 'tab active';
}

elSearch.addEventListener("keydown", function (e) {
  if (e.key === "Enter") searchCharacter();
});

function showMessage(text) {
  elMessage.innerHTML = '<div class="err">' + text + '</div>';
}

function showPageNumber() {
  for (var i = 0; i < elCurrentPages.length; i++) {
    elCurrentPages[i].innerHTML = 'Page ' + page + ' of ' + lastPage;
  }
}

function setLoading(done, total) {
  var percent = total == 0 ? 100 : Math.round(done / total * 100);
  elLoadingBar.style.width = percent + '%';
  elLoadingText.innerHTML = 'Pulling files... ' + done + ' / ' + total;
}

function searchCharacter() {
  var term = elSearch.value.trim();
  if (!term) return;
  window.location.href = 'index.html?q=' + encodeURIComponent(term) + '#listTop';
}

const getCharacters = async () => {
  loadId += 1;
  var myLoad = loadId;

  elParent.innerHTML = '';
  showPageNumber();

  var start = perPageLoad * (page - 1);
  var end = Math.min(perPageLoad * page, titles.length);
  var count = end - start;

  elLoadingBox.style.display = 'block';
  setLoading(0, count);

  for (var i = start; i < end; i++) {
    var title = titles[i];
    var photo = '';
    var photoClass = '';
    var aka = '';
    var pill = '';

    try {
      const result = await getDoc(title);
      if (result) {
        var box = getBox(result.doc);
        if (box) {
          photo = getMugSrc(box, result.doc);
          if (photo == '') {
            photo = getBustSrc(box);
            photoClass = ' contain';
          }
          aka = getValue(box, 'Aliases').split(',')[0].trim();

          var total = 0;
          for (var s = 0; s < statNames.length; s++) {
            total = total + getStat(result.doc, statNames[s]);
          }
          if (total > 0) {
            pill = 'TOTAL ' + total;
          } else {
            pill = (getValue(box, 'Occupation') || getValue(box, 'Affiliation')).split(',')[0].trim();
          }
        }
      }
    } catch (e) {
      console.error(e);
    }

    if (myLoad !== loadId) return;

    var number = i + 1;
    if (number < 10) number = '00' + number;
    else if (number < 100) number = '0' + number;

    var photoHtml = '<div class="no-photo">NO PHOTO</div>';
    if (photo != '') {
      photoHtml = '<img class="thumb' + photoClass + '" src="' + photo + '" alt="' + title + '" onerror="this.style.display=\'none\'">';
    }
    var akaHtml = aka != '' ? 'AKA ' + aka : '&nbsp;';
    var pillHtml = pill != '' ? '<div class="file-pill">' + pill + '</div>' : '';

    elParent.insertAdjacentHTML('beforeend', `
      <div class="col-6 col-md-4 col-lg-3">
        <a class="file-card" href="view.html?title=` + encodeURIComponent(title) + `&` + back + `&page=` + page + `">
          <div class="file-photo">` + photoHtml + `</div>
          <div class="file-body">
            <div class="file-no">FILE #` + number + `</div>
            <div class="file-name">` + title + `</div>
            <div class="file-aka">` + akaHtml + `</div>
            ` + pillHtml + `
          </div>
        </a>
      </div>
    `);

    setLoading(i - start + 1, count);
  }

  elLoadingBox.style.display = 'none';
}

const loadTitles = async () => {
  try {
    titles = await getTitles(q == '' ? list : 'all');
  } catch (e) {
    elLoadingBox.style.display = 'none';
    showMessage('Could not reach the Dispatch Wiki. Check your connection and try again.');
    console.error(e);
    return;
  }

  if (q != '') {
    var matches = [];
    for (var i = 0; i < titles.length; i++) {
      if (titles[i].toLowerCase().includes(q.toLowerCase())) {
        matches.push(titles[i]);
      }
    }
    titles = matches;
  }

  lastPage = Math.max(1, Math.ceil(titles.length / perPageLoad));
  if (page > lastPage) page = lastPage;

  if (q != '') {
    elCount.textContent = titles.length + ' files found for "' + q + '"';
  } else {
    elCount.innerHTML = titles.length + ' files';
  }

  if (titles.length == 0) {
    elLoadingBox.style.display = 'none';
    showPageNumber();
    showMessage('No file found for that name. Try a name like Invisigal or Golem.');
    return;
  }

  getCharacters();
}

function scrollToList() {
  document.getElementById("listTop").scrollIntoView();
}

function prev() {
  page -= 1;
  if (page == 0) {
    page = lastPage;
  }
  getCharacters();
  scrollToList();
}

function next() {
  page += 1;
  if (page > lastPage) {
    page = 1;
  }
  getCharacters();
  scrollToList();
}

loadTitles();
