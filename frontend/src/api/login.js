import api_server, { siteConfig } from "@/config";
import { getCookie, setCookie } from "@/lib/cookie";


/**
 * 初始化&类型
 */

// 登陆页：先记住所选平台，OAuth 回跳后仍停留在对应频道与当前分享页
export function goLogin(type, next) {
  setUserType(type)
  let target = next;
  if (!target && typeof window !== "undefined") {
    target =
      window.location.pathname +
      window.location.search +
      window.location.hash;
  }
  let url = api_server + "/oauth/" + type.toLowerCase() + "/login";
  if (target && target !== "/") {
    url += "?next=" + encodeURIComponent(target);
  }
  window.location.href = url;
}

// 记载使用类型
export function setUserType(type) {
  setCookie("usingType", type);
}

// 获取使用类型
export function getUserType() {
  let type = getCookie("usingType");
  if (type != "GitHub" && !(siteConfig.giteeEnabled && type === "Gitee")) {
    setCookie("usingType", "GitHub"); // default
    return "GitHub";
  }
  return type;
}

// 获取github和gitee相反字符串
export function getOtherType(type) {
  if (type.toLowerCase() == "github") {
    return "Gitee";
  } else {
    return "GitHub";
  }
}

/**
 * 用户信息相关
 */

// 登陆态
export function isLogin(ctype = getUserType()) {
  let type = ctype.toLowerCase();
  return getCookie(type + "Id") != "";
}

// 获取用户信息
export function getUser(ctype = getUserType()) {
  let type = ctype.toLowerCase();
  let user = {
    name: getCookie(type + "Name"),
    avatar: getCookie(type + "Avatar"),
  };
  return user;
}
