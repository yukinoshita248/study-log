// 画面の切り替えと、アプリの起動を担当するファイル

// メニューのボタンと、切り替える画面をすべて集める
const menuButtons = document.querySelectorAll(".menu-button");
const screens = document.querySelectorAll(".screen");

// 指定した id の画面だけを表示する
function showScreen(screenId) {
  // 学びメモは受講リストから開くので、メニューは「受講リスト」に目印を付ける
  const menuScreenId = screenId === "screen-memo" ? "screen-courses" : screenId;

  screens.forEach(function (screen) {
    // id が一致しない画面を隠す
    screen.hidden = screen.id !== screenId;
  });

  menuButtons.forEach(function (button) {
    // 今開いている画面のボタンに目印を付ける（色は style.css で変えている）
    if (button.dataset.screen === menuScreenId) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });

  // まとめ画面は、開くたびに最新の内容で作り直す
  if (screenId === "screen-summary") {
    renderSummary();
  }

  window.scrollTo(0, 0); // 画面の一番上から表示する
}

// メニューのボタンが押されたら、対応する画面を表示する
menuButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    showScreen(button.dataset.screen);
  });
});

// ===== アプリの起動 =====

// ページを開いたときに、講座の一覧を表示する
// （他のファイルの機能も使うので、最後に読み込まれるこのファイルで実行する）
renderCourses();
