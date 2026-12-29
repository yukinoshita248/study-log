// 学びメモ画面を担当するファイル

const memoForm = document.getElementById("memo-form");
const memoCourseTitle = document.getElementById("memo-course-title");
const memoBackButton = document.getElementById("memo-back-button");
const memoStatus = document.getElementById("memo-status");

// 「一番大事だと思ったこと」の3つの入力欄
const keyPointFields = memoForm.querySelectorAll(".key-point");

// 1つの項目に1つの入力欄があるもの
// （HTML の name と、storage.js の createEmptyMemo の項目名を同じにしてある）
const MEMO_FIELD_NAMES = [
  "attendedDate",
  "workChange",
  "tryNow",
  "tryScene",
  "unclear",
  "askTo",
  "interviewLine",
  "triedDate",
  "whatIDid",
  "result",
  "nextImprovement"
];

// 入力が止まってから保存するまでの時間（1000 で1秒）
const AUTO_SAVE_DELAY = 500;

let openedCourseId = null;      // 今メモを開いている講座の id
let hasUnsavedChanges = false;  // まだ保存していない入力があるか
let autoSaveTimer = null;       // 自動保存までの待ち時間を数えるタイマー

// ===== 入力欄とデータのやり取り =====

// 保存されているメモの内容を、入力欄に入れる
function fillMemoForm(memo) {
  MEMO_FIELD_NAMES.forEach(function (name) {
    memoForm.elements[name].value = memo[name] || "";
  });
  keyPointFields.forEach(function (field, index) {
    field.value = memo.keyPoints[index] || "";
  });
}

// 入力欄の内容を集めて、保存する形にする
function readMemoForm() {
  const memo = {};
  MEMO_FIELD_NAMES.forEach(function (name) {
    memo[name] = memoForm.elements[name].value;
  });
  memo.keyPoints = Array.from(keyPointFields, function (field) {
    return field.value;
  });
  return memo;
}

// ===== 入力欄の高さ =====

// 書いた量に合わせて、入力欄の高さを変える
function fitHeight(textarea) {
  const scrollPosition = window.scrollY;
  // いったん最初の高さに戻してから、文章全体が入る高さを測る
  textarea.style.height = "auto";
  const borderHeight = textarea.offsetHeight - textarea.clientHeight;
  textarea.style.height = (textarea.scrollHeight + borderHeight) + "px";
  // 高さを戻したときに画面の位置がずれることがあるので、元の位置に合わせる
  window.scrollTo(0, scrollPosition);
}

function fitAllHeights() {
  memoForm.querySelectorAll("textarea").forEach(fitHeight);
}

// 画面の幅が変わると折り返しの位置も変わるので、高さを測り直す
window.addEventListener("resize", function () {
  if (!document.getElementById("screen-memo").hidden) {
    fitAllHeights();
  }
});

// ===== 自動保存 =====

// 保存の状況を画面に表示する
function showMemoStatus(text, isError) {
  memoStatus.textContent = text;
  memoStatus.classList.toggle("memo-status-error", isError);
}

// 今の時刻を「14:32」の形にする
function getTimeText() {
  const now = new Date();
  const hours = String(now.getHours()).padStart(2, "0");
  const minutes = String(now.getMinutes()).padStart(2, "0");
  return hours + ":" + minutes;
}

// まだ保存していない入力があれば、すぐに保存する
// 保存できなかったときだけ false を返す
function saveMemoNow() {
  clearTimeout(autoSaveTimer);
  if (!hasUnsavedChanges) {
    return true;
  }

  // 最新のデータを読み込み、この講座のメモだけを書き換える
  const data = loadData();
  const course = data === null ? undefined : findCourse(data, openedCourseId);
  if (course !== undefined) {
    course.memo = Object.assign({}, course.memo, readMemoForm());
    if (saveData(data)) {
      hasUnsavedChanges = false;
      showMemoStatus("保存しました " + getTimeText(), false);
      return true;
    }
  }

  showMemoStatus("保存できませんでした", true);
  return false;
}

// 入力があるたびに呼ばれる
// 前のタイマーを取り消してから数え直すので、入力が止まったときに1回だけ保存される
memoForm.addEventListener("input", function (event) {
  if (event.target.tagName === "TEXTAREA") {
    fitHeight(event.target);
  }

  hasUnsavedChanges = true;
  showMemoStatus("保存中…", false);
  clearTimeout(autoSaveTimer);
  autoSaveTimer = setTimeout(saveMemoNow, AUTO_SAVE_DELAY);
});

// ===== 画面を開く・離れる =====

// メモ画面を離れてよいか調べる（離れる前に、残っている入力を保存する）
function canLeaveMemo() {
  if (saveMemoNow()) {
    return true;
  }
  const isConfirmed = confirm("保存できませんでした。このまま画面を離れると、保存できていない入力は失われます。離れますか？");
  if (isConfirmed) {
    hasUnsavedChanges = false;
  }
  return isConfirmed;
}

// 指定した講座の学びメモ画面を開く
function openMemo(courseId) {
  hideCourseMessage();
  const data = loadData();
  const course = data === null ? undefined : findCourse(data, courseId);
  if (course === undefined) {
    showCourseMessage("講座を読み込めませんでした。ページを再読み込みしてください。");
    return;
  }

  openedCourseId = courseId;
  hasUnsavedChanges = false;
  showMemoStatus("自動で保存します", false);
  memoCourseTitle.textContent = course.title;
  // 空のメモに保存済みの内容を重ねる（足りない項目があっても空欄になる）
  fillMemoForm(Object.assign(createEmptyMemo(), course.memo));
  showScreen("screen-memo");
  fitAllHeights(); // 隠れている間は高さを測れないので、表示した後に行う
}

// 「受講リストに戻る」が押されたとき
memoBackButton.addEventListener("click", function () {
  if (canLeaveMemo()) {
    showScreen("screen-courses");
  }
});

// 上のメニューが押されたとき
// 最後の true は、app.js の画面切り替えより先に実行するための指定
document.querySelector(".menu").addEventListener("click", function (event) {
  if (!canLeaveMemo()) {
    event.stopPropagation(); // 画面の切り替えを止める
  }
}, true);

// ページを閉じる・再読み込みするとき（保存できなければ、ブラウザが確認を出す）
window.addEventListener("beforeunload", function (event) {
  if (!saveMemoNow()) {
    event.preventDefault();
  }
});

// 別のアプリやタブに切り替えたとき（スマートフォンでは、そのまま閉じられることがある）
document.addEventListener("visibilitychange", function () {
  if (document.visibilityState === "hidden") {
    saveMemoNow();
  }
});

// Enter キーなどでページが再読み込みされるのを止める
memoForm.addEventListener("submit", function (event) {
  event.preventDefault();
});
