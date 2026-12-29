// 画面の切り替えを担当するファイル

// メニューのボタンと、切り替える画面をすべて集める
const menuButtons = document.querySelectorAll(".menu-button");
const screens = document.querySelectorAll(".screen");

// 指定した id の画面だけを表示する
function showScreen(screenId) {
  screens.forEach(function (screen) {
    // id が一致しない画面を隠す
    screen.hidden = screen.id !== screenId;
  });

  menuButtons.forEach(function (button) {
    // 今開いている画面のボタンに目印を付ける（色は style.css で変えている）
    if (button.dataset.screen === screenId) {
      button.setAttribute("aria-current", "page");
    } else {
      button.removeAttribute("aria-current");
    }
  });
}

// メニューのボタンが押されたら、対応する画面を表示する
menuButtons.forEach(function (button) {
  button.addEventListener("click", function () {
    showScreen(button.dataset.screen);
  });
});
