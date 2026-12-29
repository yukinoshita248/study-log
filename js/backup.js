// データのバックアップ（JSON の書き出しと読み込み）を担当するファイル

const exportButton = document.getElementById("export-button");
const importButton = document.getElementById("import-button");
const importFile = document.getElementById("import-file");
const backupStatus = document.getElementById("backup-status");

// 結果をボタンの下に表示する
function showBackupStatus(text, isError) {
  backupStatus.textContent = text;
  backupStatus.classList.toggle("backup-status-error", isError);
}

// ===== 書き出し =====

// 「JSONを書き出す」が押されたとき
exportButton.addEventListener("click", function () {
  const data = loadData();
  if (data === null) {
    showBackupStatus("保存されているデータを読み込めないため、書き出せませんでした。", true);
    return;
  }
  if (data.courses.length === 0) {
    showBackupStatus("書き出す講座がありません。", true);
    return;
  }

  // 最後の 2 は、人が見ても読みやすいように字下げする指定
  const text = JSON.stringify(data, null, 2);
  downloadFile("study-log-backup-" + getTodayText() + ".json", text, "application/json");
  showBackupStatus("書き出しを開始しました（" + data.courses.length + "講座）", false);
});

// ===== 読み込むデータの検査 =====

// { } の形のデータかどうか
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isText(value) {
  return typeof value === "string";
}

// 学びメモとして正しいか（項目が足りないのはよいが、あるなら正しい形であること）
function isValidMemo(memo) {
  if (!isObject(memo)) {
    return false;
  }
  const areTextsValid = MEMO_FIELD_NAMES.every(function (name) {
    return memo[name] === undefined || isText(memo[name]);
  });
  const areKeyPointsValid = memo.keyPoints === undefined ||
    (Array.isArray(memo.keyPoints) && memo.keyPoints.length <= 3 && memo.keyPoints.every(isText));
  return areTextsValid && areKeyPointsValid;
}

// 講座として正しいか
function isValidCourse(course) {
  return isObject(course) &&
    isText(course.id) && course.id !== "" &&
    isText(course.title) && course.title.trim() !== "" &&
    isText(course.wantToLearn) &&
    isText(course.plannedDate) &&
    isText(course.goal) &&
    Object.keys(STATUS_CLASSES).includes(course.status) &&
    isValidMemo(course.memo);
}

// ファイルの文字を検査して、結果を返す
// 正しいときは { data: データ }、正しくないときは { error: 理由 } になる
function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    return { error: "JSON形式のファイルではないか、内容が壊れています。" };
  }

  if (!isObject(data) || !Number.isInteger(data.schemaVersion) || data.schemaVersion < 1 || !Array.isArray(data.courses)) {
    return { error: "このアプリのバックアップファイルではありません。" };
  }
  if (data.schemaVersion > SCHEMA_VERSION) {
    return { error: "新しいバージョンのアプリで作られたファイルです。アプリを更新してから読み込んでください。" };
  }
  if (!data.courses.every(isValidCourse)) {
    return { error: "正しくない形式の講座が含まれています。" };
  }

  // 同じ id の講座があると、編集や削除のときに区別できなくなる
  // （Set は、同じ値を1つにまとめる入れ物）
  const ids = data.courses.map(function (course) { return course.id; });
  if (new Set(ids).size !== ids.length) {
    return { error: "同じ番号の講座が重複しています。" };
  }
  return { data: data };
}

// ===== 読み込み（復元） =====

// 今のデータを置き換えてよいか確認する
function confirmReplace(newCount) {
  const current = loadData();
  if (current === null) {
    return confirm(
      "今の保存データは、壊れていて読み込めません。\n" +
      "ファイルのデータ（" + newCount + "講座）で置き換えますか？"
    );
  }
  if (current.courses.length === 0) {
    return true; // 上書きされる講座がないので、確認しない
  }
  return confirm(
    "今あるデータ（" + current.courses.length + "講座）を、ファイルのデータ（" + newCount + "講座）で置き換えます。\n" +
    "今のデータは元に戻せません。必要な場合は、先に「JSONを書き出す」で控えを取ってください。\n" +
    "置き換えますか？"
  );
}

// 選ばれたファイルを読み込んで、データを置き換える
async function importBackup(file) {
  let text;
  try {
    text = await file.text();
  } catch (error) {
    showBackupStatus("ファイルを開けませんでした。今のデータは変わっていません。", true);
    return;
  }

  const result = parseBackup(text);
  if (result.error !== undefined) {
    showBackupStatus("読み込めませんでした。" + result.error + "今のデータは変わっていません。", true);
    return;
  }

  const count = result.data.courses.length;
  if (!confirmReplace(count)) {
    showBackupStatus("読み込みをやめました。今のデータは変わっていません。", false);
    return;
  }
  if (!saveData(result.data)) {
    showBackupStatus("保存できませんでした。今のデータは変わっていません。", true);
    return;
  }

  closeCourseForm(); // 入力中のフォームを閉じて、一覧を新しいデータで作り直す
  showBackupStatus("読み込みました（" + count + "講座）", false);
}

// 「JSONを読み込む」が押されたら、ファイルを選ぶ画面を開く
importButton.addEventListener("click", function () {
  importFile.click();
});

// ファイルが選ばれたとき
importFile.addEventListener("change", async function () {
  const file = importFile.files[0];
  if (file === undefined) {
    return;
  }
  await importBackup(file);
  importFile.value = ""; // 同じファイルを続けて選んでも反応するように、選択を空に戻す
});
