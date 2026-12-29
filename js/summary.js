// まとめ画面を担当するファイル

const summaryMessage = document.getElementById("summary-message");
const summaryEmptyMessage = document.getElementById("summary-empty-message");
const summaryList = document.getElementById("summary-list");
const summaryStatus = document.getElementById("summary-status");
const copyMarkdownButton = document.getElementById("copy-markdown-button");
const downloadMarkdownButton = document.getElementById("download-markdown-button");

// まとめに表示する項目と、その順番
// （name は、storage.js の createEmptyMemo の項目名と同じ）
const SUMMARY_ITEMS = [
  { name: "interviewLine", label: "振り返り面談で話す一文" },
  { name: "keyPoints", label: "一番大事だと思ったこと" },
  { name: "workChange", label: "仕事に当てはめると変えた方がよさそうなこと" },
  { name: "tryNow", label: "すぐに試せること" },
  { name: "tryScene", label: "試す場面" },
  { name: "unclear", label: "まだ分からないこと" },
  { name: "askTo", label: "確認先" },
  { name: "triedDate", label: "実際に試した日" },
  { name: "whatIDid", label: "やったこと" },
  { name: "result", label: "結果・反応" },
  { name: "nextImprovement", label: "次に改善すること" }
];

// ===== 表示する内容を集める =====

// 状態が「完了」の講座だけを取り出す
function getCompletedCourses(data) {
  return data.courses.filter(function (course) {
    return course.status === "完了";
  });
}

// メモの中から、入力されている項目だけを取り出す
// 結果は { label: 項目名, texts: [内容, …] } を並べたものになる
function getFilledItems(memo) {
  const filledItems = [];
  SUMMARY_ITEMS.forEach(function (item) {
    // 「一番大事だと思ったこと」は最大3つあるので、ほかの項目も同じ「並び」の形にそろえる
    const texts = [].concat(memo[item.name] || "")
      .map(function (text) { return text.trim(); })
      .filter(function (text) { return text !== ""; });

    if (texts.length > 0) {
      filledItems.push({ label: item.label, isList: item.name === "keyPoints", texts: texts });
    }
  });
  return filledItems;
}

// ===== 画面に表示する =====

// 項目1つ分の内容を作る
function createSummaryContent(item) {
  const content = document.createElement("dd");
  if (item.isList) {
    // 箇条書きにする
    const list = document.createElement("ul");
    list.className = "summary-points";
    item.texts.forEach(function (text) {
      list.append(createTextElement("li", "", text));
    });
    content.append(list);
  } else {
    content.textContent = item.texts[0];
  }
  return content;
}

// 講座1つ分のまとめを作る
// details は、summary の部分を押すと残りの内容が開閉する、HTML に標準である部品
function createSummaryItem(course) {
  const memo = Object.assign(createEmptyMemo(), course.memo);

  // いつも見えている部分：講座名・受講日・目標とのつながり
  const heading = document.createElement("summary");
  heading.className = "summary-heading";
  heading.append(createTextElement("h3", "course-title", course.title));
  if (memo.attendedDate !== "") {
    heading.append(createTextElement("span", "summary-info", "受講日：" + memo.attendedDate));
  }
  if (course.goal !== "") {
    heading.append(createTextElement("span", "summary-info", "目標とのつながり：" + course.goal));
  }

  const details = document.createElement("details");
  details.append(heading, createSummaryBody(course.id, memo));

  const element = document.createElement("li");
  element.className = "course-item summary-item";
  element.append(details);
  return element;
}

// 開いたときに見える部分：学びメモの内容
function createSummaryBody(courseId, memo) {
  const filledItems = getFilledItems(memo);
  if (filledItems.length === 0) {
    return createTextElement("p", "summary-no-memo", "学びメモはまだ書かれていません。");
  }

  const list = document.createElement("dl");
  list.className = "course-details";
  filledItems.forEach(function (item) {
    list.append(createTextElement("dt", "", item.label), createSummaryContent(item));
  });

  const body = document.createElement("div");
  body.className = "summary-body";
  body.append(createCourseCopyArea(courseId), list);
  return body;
}

// 「この講座をコピー」ボタンと、結果を知らせる場所を作る
function createCourseCopyArea(courseId) {
  const button = createTextElement("button", "button", "この講座をコピー（Markdown）");
  button.type = "button";
  const status = createTextElement("p", "", "");
  status.setAttribute("role", "status");

  button.addEventListener("click", async function () {
    const data = loadData();
    const course = data === null ? undefined : findCourse(data, courseId);
    const isCopied = course !== undefined && await copyText(createCourseMarkdown(course) + "\n");
    status.textContent = isCopied ? "コピーしました" : "コピーできませんでした";
  });

  const area = document.createElement("div");
  area.className = "summary-copy";
  area.append(button, status);
  return area;
}

// 保存されているデータを読み込んで、まとめを作り直す
function renderSummary() {
  const data = loadData();
  summaryList.replaceChildren(); // 今の表示をいったん空にする
  summaryStatus.textContent = "";
  summaryMessage.hidden = data !== null;
  setMarkdownButtonsEnabled(false); // 出力できる講座があると分かるまで、押せないようにする

  if (data === null) {
    summaryMessage.textContent = "保存されているデータを読み込めませんでした。";
    summaryEmptyMessage.hidden = true;
    return;
  }

  const courses = getCompletedCourses(data);
  courses.forEach(function (course) {
    summaryList.append(createSummaryItem(course));
  });
  summaryEmptyMessage.hidden = courses.length > 0;
  setMarkdownButtonsEnabled(courses.length > 0);
}

function setMarkdownButtonsEnabled(isEnabled) {
  copyMarkdownButton.disabled = !isEnabled;
  downloadMarkdownButton.disabled = !isEnabled;
}

// ===== Markdown を作る =====

// Markdown では、行の終わりに空白を2つ付けると、その場所で改行される
function toMarkdownText(text) {
  return text.replaceAll("\n", "  \n");
}

// 箇条書きの1行を作る（2行目以降は、字下げして同じ項目の続きにする）
function toMarkdownListItem(text) {
  return "- " + text.replaceAll("\n", "  \n  ");
}

// 講座1つ分の Markdown を作る
function createCourseMarkdown(course) {
  const memo = Object.assign(createEmptyMemo(), course.memo);
  const blocks = ["## " + course.title];

  const infoLines = [];
  if (memo.attendedDate !== "") {
    infoLines.push("- 受講日：" + memo.attendedDate);
  }
  if (course.goal !== "") {
    infoLines.push("- 目標とのつながり：" + course.goal);
  }
  if (infoLines.length > 0) {
    blocks.push(infoLines.join("\n"));
  }

  const filledItems = getFilledItems(memo);
  if (filledItems.length === 0) {
    blocks.push("学びメモはまだ書かれていません。");
  }
  filledItems.forEach(function (item) {
    blocks.push("### " + item.label);
    if (item.isList) {
      blocks.push(item.texts.map(toMarkdownListItem).join("\n"));
    } else {
      blocks.push(toMarkdownText(item.texts[0]));
    }
  });

  return blocks.join("\n\n"); // まとまりごとに1行空ける
}

// 完了した講座すべての Markdown を作る（データを読み込めないときは null）
function createSummaryMarkdown() {
  const data = loadData();
  if (data === null) {
    return null;
  }
  const courseTexts = getCompletedCourses(data).map(createCourseMarkdown);
  return ["# 学びメモ まとめ"].concat(courseTexts).join("\n\n") + "\n";
}

// ===== コピーとダウンロード =====

// 文字をコピーする。成功したら true を返す
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (error) {
    // 上の方法が使えないブラウザでは、見えない入力欄を使う昔からの方法でコピーする
    const area = document.createElement("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.append(area);
    area.select();
    const isCopied = document.execCommand("copy");
    area.remove();
    return isCopied;
  }
}

// 今日の日付を「2027-01-01」の形にする
function getTodayText() {
  const today = new Date();
  const month = String(today.getMonth() + 1).padStart(2, "0"); // 月は0から始まるので1を足す
  const day = String(today.getDate()).padStart(2, "0");
  return today.getFullYear() + "-" + month + "-" + day;
}

// 文字の内容を、ファイルとしてダウンロードする
function downloadFile(fileName, text, fileType) {
  const blob = new Blob([text], { type: fileType }); // 文字からファイルの中身を作る
  const url = URL.createObjectURL(blob);             // ダウンロード用の一時的なリンクを作る
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  // ダウンロードが始まった後に、一時的なリンクを片付ける
  setTimeout(function () {
    URL.revokeObjectURL(url);
  }, 10000);
}

copyMarkdownButton.addEventListener("click", async function () {
  const markdown = createSummaryMarkdown();
  const isCopied = markdown !== null && await copyText(markdown);
  summaryStatus.textContent = isCopied ? "コピーしました" : "コピーできませんでした";
});

downloadMarkdownButton.addEventListener("click", function () {
  const markdown = createSummaryMarkdown();
  if (markdown === null) {
    summaryStatus.textContent = "ダウンロードできませんでした";
    return;
  }
  downloadFile("study-log-" + getTodayText() + ".md", markdown, "text/markdown");
  summaryStatus.textContent = "ダウンロードを開始しました";
});
