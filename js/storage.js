// データの保存と読み込みを担当するファイル

// localStorage の中で、このアプリのデータに付ける名前
// （変えると以前のデータを読めなくなるので、変更しないこと）
const STORAGE_KEY = "study-log:data";

// データ形式の版番号（将来、形式を変えるときに使う）
const SCHEMA_VERSION = 1;

// 講座が1つもない、最初の状態のデータを作る
function createEmptyData() {
  return { schemaVersion: SCHEMA_VERSION, courses: [] };
}

// 何も書かれていない学びメモを作る（入力画面は STEP 4 で作る）
function createEmptyMemo() {
  return {
    attendedDate: "",          // 受講日
    keyPoints: ["", "", ""],   // 一番大事だと思ったこと（最大3つ）
    workChange: "",            // 仕事に当てはめると変えた方がよさそうなこと
    tryNow: "",                // すぐに試せること
    tryScene: "",              // 試す場面
    unclear: "",               // まだ分からないこと
    askTo: "",                 // 確認先
    interviewLine: "",         // 振り返り面談で話す一文
    triedDate: "",             // 実際に試した日
    whatIDid: "",              // やったこと
    result: "",                // 結果・反応
    nextImprovement: ""        // 次に改善すること
  };
}

// 保存されているデータを読み込む
// 読み込めないときは null を返す（元のデータには触らない）
function loadData() {
  try {
    const text = localStorage.getItem(STORAGE_KEY);

    // まだ一度も保存していないとき
    if (text === null) {
      return createEmptyData();
    }

    // 保存されている文字列を、JavaScript で扱える形に戻す
    const data = JSON.parse(text);
    if (data === null || !Array.isArray(data.courses)) {
      return null;
    }
    return data;
  } catch (error) {
    console.error("データを読み込めませんでした", error);
    return null;
  }
}

// データを保存する。成功したら true、失敗したら false を返す
function saveData(data) {
  try {
    // localStorage には文字列しか入らないので、JSON という文字列の形に変える
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    console.error("データを保存できませんでした", error);
    return false;
  }
}
