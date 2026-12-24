/**
 * 将日期(time string)转换为 '3分钟前'
 */
export function getPastTimeString(timeString) {
  let resTime;
  let cardTime = new Date(timeString);
  let nowTime = new Date();
  let diffTime = nowTime.getTime() + 9000 - cardTime.getTime();
  if (diffTime < 60 * 1000) {
    resTime = Math.floor(diffTime / 1000) + "秒前";
  } else if (diffTime < 3600 * 1000) {
    resTime = Math.floor(diffTime / (60 * 1000)) + "分钟前";
  } else if (diffTime < 3600 * 24 * 1000) {
    resTime = Math.floor(diffTime / (3600 * 1000)) + "小时前";
  } else {
    resTime = Math.floor(diffTime / (3600 * 24 * 1000)) + "天前";
  }
  return resTime;
}


