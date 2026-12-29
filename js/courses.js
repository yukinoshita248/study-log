// 受講リスト画面（講座の追加・編集・削除と一覧表示）を担当するファイル

// HTML の中から、使う部品を取り出しておく
const addCourseButton = document.getElementById("add-course-button");
const courseForm = document.getElementById("course-form");
const courseFormTitle = document.getElementById("course-form-title");
const cancelCourseButton = document.getElementById("cancel-course-button");
const courseMessage = document.getElementById("course-message");
const courseEmptyMessage = document.getElementById("course-empty-message");
const courseList = document.getElementById("course-list");

// 編集中の講座の id（新しく追加するときは null）
let editingCourseId = null;

// 状態ごとの色を決める class 名（色は style.css に書いてある）
const STATUS_CLASSES = {
  "未受講": "status-not-started",
  "受講中": "status-in-progress",
  "完了": "status-done"
};

// ===== メッセージ =====

function showCourseMessage(text) {
  courseMessage.textContent = text;
  courseMessage.hidden = false;
  courseMessage.scrollIntoView({ block: "nearest" }); // メッセージが見える位置まで動かす
}

function hideCourseMessage() {
  courseMessage.hidden = true;
}

// ===== 一覧表示 =====

// 文字を入れた HTML の部品を1つ作る
// textContent を使うと、入力に記号が含まれていても、ただの文字として表示される
function createTextElement(tagName, className, text) {
  const element = document.createElement(tagName);
  element.className = className;
  element.textContent = text;
  return element;
}

// 講座の枠の下に並べるボタンを1つ作る
function createCourseButton(text, className, course, onClick) {
  const button = createTextElement("button", className, text);
  button.type = "button";
  // 画面の読み上げ機能でも、どの講座のボタンか分かるようにする
  button.setAttribute("aria-label", text + "：" + course.title);
  button.addEventListener("click", function () {
    onClick(course.id);
  });
  return button;
}

// 講座1つ分の表示を作る
function createCourseItem(course) {
  const item = document.createElement("li");
  item.className = "course-item";

  // 1行目：状態と受講予定日
  const topRow = document.createElement("div");
  topRow.className = "course-top";
  const statusClass = STATUS_CLASSES[course.status] || "";
  topRow.append(
    createTextElement("span", "status " + statusClass, course.status),
    createTextElement("span", "course-date", "受講予定日：" + (course.plannedDate || "未定"))
  );

  // 項目名と内容の組み合わせ
  const details = document.createElement("dl");
  details.className = "course-details";
  details.append(
    createTextElement("dt", "", "学びたいこと"),
    createTextElement("dd", "", course.wantToLearn || "未入力"),
    createTextElement("dt", "", "目標とのつながり"),
    createTextElement("dd", "", course.goal || "未入力")
  );

  const buttons = document.createElement("div");
  buttons.className = "course-buttons";
  buttons.append(
    createCourseButton("学びメモを書く", "button button-primary", course, openMemo),
    createCourseButton("編集", "button", course, openEditForm),
    createCourseButton("削除", "button button-danger", course, deleteCourse)
  );

  item.append(topRow, createTextElement("h3", "course-title", course.title), details, buttons);
  return item;
}

// 保存されている講座を読み込んで、一覧を作り直す
function renderCourses() {
  const data = loadData();
  courseList.replaceChildren(); // 今の一覧をいったん空にする

  // 読み込めないときは、元のデータを上書きしないように追加も止める
  if (data === null) {
    courseEmptyMessage.hidden = true;
    addCourseButton.disabled = true;
    showCourseMessage("保存されているデータを読み込めませんでした。元のデータを守るため、講座の追加を止めています。");
    return;
  }

  addCourseButton.disabled = false; // 復元して読み込めるようになったら、また押せるようにする
  data.courses.forEach(function (course) {
    courseList.append(createCourseItem(course));
  });
  courseEmptyMessage.hidden = data.courses.length > 0;
}

// id が一致する講座を探す（見つからないときは undefined になる）
function findCourse(data, courseId) {
  return data.courses.find(function (course) {
    return course.id === courseId;
  });
}

// ===== 入力フォームを開く・閉じる =====

// フォームを表示する。書くことに集中できるよう、その間は一覧を隠す
function showCourseForm(formTitle) {
  hideCourseMessage();
  courseFormTitle.textContent = formTitle;
  courseForm.hidden = false;
  addCourseButton.hidden = true;
  courseEmptyMessage.hidden = true;
  courseList.hidden = true;
  courseForm.elements.title.focus();
}

// 「講座を追加」が押されたとき
function openAddForm() {
  editingCourseId = null;
  courseForm.reset(); // 前回の入力を消す
  showCourseForm("講座を追加");
}

// 「編集」が押されたとき：今の内容をフォームに入れて開く
function openEditForm(courseId) {
  const data = loadData();
  const course = data === null ? undefined : findCourse(data, courseId);
  if (course === undefined) {
    showCourseMessage("講座を読み込めませんでした。ページを再読み込みしてください。");
    return;
  }

  editingCourseId = courseId;
  const fields = courseForm.elements;
  fields.title.value = course.title;
  fields.wantToLearn.value = course.wantToLearn;
  fields.plannedDate.value = course.plannedDate;
  fields.status.value = course.status;
  fields.goal.value = course.goal;
  showCourseForm("講座を編集");
}

// フォームを閉じて、一覧に戻る
function closeCourseForm() {
  editingCourseId = null;
  hideCourseMessage();
  courseForm.hidden = true;
  addCourseButton.hidden = false;
  courseList.hidden = false;
  renderCourses();
}

// ===== 講座の保存（追加と編集で共通） =====

// フォームの「保存」が押されたとき
function handleCourseSubmit(event) {
  event.preventDefault(); // ページが再読み込みされるのを止める

  const fields = courseForm.elements;
  const title = fields.title.value.trim(); // trim は前後の空白を取り除く
  if (title === "") {
    showCourseMessage("講座名を入力してください。");
    fields.title.focus();
    return;
  }

  const data = loadData();
  if (data === null) {
    showCourseMessage("保存されているデータを読み込めないため、保存できませんでした。");
    return;
  }

  let course;
  if (editingCourseId === null) {
    // 追加のとき：新しい講座を一覧の最後に加える
    course = {
      id: "course-" + Date.now(), // 現在時刻の数字を使い、講座ごとに違う番号にする
      memo: createEmptyMemo()
    };
    data.courses.push(course);
  } else {
    // 編集のとき：元の講座を探して書き換える（学びメモはそのまま残る）
    course = findCourse(data, editingCourseId);
    if (course === undefined) {
      showCourseMessage("編集中の講座が見つからないため、保存できませんでした。");
      return;
    }
  }

  course.title = title;
  course.wantToLearn = fields.wantToLearn.value.trim();
  course.plannedDate = fields.plannedDate.value;
  course.status = fields.status.value;
  course.goal = fields.goal.value.trim();

  // 保存に失敗したときは、入力内容が消えないようにフォームを開いたままにする
  if (!saveData(data)) {
    showCourseMessage("保存できませんでした。ブラウザの設定や空き容量を確認してください。");
    return;
  }

  closeCourseForm();
}

// ===== 講座の削除 =====

// 「削除」が押されたとき
function deleteCourse(courseId) {
  hideCourseMessage();
  const data = loadData();
  const course = data === null ? undefined : findCourse(data, courseId);
  if (course === undefined) {
    showCourseMessage("講座を読み込めませんでした。ページを再読み込みしてください。");
    return;
  }

  // 「OK」なら true、「キャンセル」なら false になる
  const isConfirmed = confirm(
    "「" + course.title + "」を削除しますか？\n" +
    "この講座の学びメモも一緒に削除されます。この操作は元に戻せません。"
  );
  if (!isConfirmed) {
    return;
  }

  // 削除する講座以外を残す
  data.courses = data.courses.filter(function (item) {
    return item.id !== courseId;
  });

  if (!saveData(data)) {
    showCourseMessage("削除できませんでした。ブラウザの設定を確認してください。");
    return;
  }
  renderCourses();
}

addCourseButton.addEventListener("click", openAddForm);
cancelCourseButton.addEventListener("click", closeCourseForm);
courseForm.addEventListener("submit", handleCourseSubmit);
