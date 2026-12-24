/** 登録の画面で、1つずつ決めていく項目 */
export type RegisterStep = "name" | "id" | "password";
/** 登録できなかったとき、どの項目を直すか */
export type RegisterState = { error?: string; at?: RegisterStep };
