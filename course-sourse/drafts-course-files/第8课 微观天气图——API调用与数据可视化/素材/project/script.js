// ====================== 替换成你自己的高德 Web API key ======================
const AMAP_KEY = "9cb435a41dc5b55237480908827c0b43";
// ======================================================================

// 获取DOM元素
const cityInput = document.getElementById("cityInput");
const searchBtn = document.getElementById("searchBtn");
const weatherResult = document.getElementById("weatherResult");

// 点击查询按钮
searchBtn.addEventListener("click", () => {
  const city = cityInput.value.trim();
  if (!city) {
    weatherResult.innerHTML = "⚠️ 请输入城市名称";
    return;
  }
  getWeather(city);
});

// 回车查询
cityInput.addEventListener("keyup", (e) => {
  if (e.key === "Enter") {
    searchBtn.click();
  }
});

// 请求高德天气API
async function getWeather(city) {
  weatherResult.innerHTML = "⏳ 正在获取天气...";

  const url = `https://restapi.amap.com/v3/weather/weatherInfo?city=${encodeURIComponent(city)}&key=${AMAP_KEY}&extensions=base`;

  try {
    const res = await fetch(url);
    const data = await res.json();

    if (data.status === "1" && data.lives && data.lives.length > 0) {
      const weather = data.lives[0];
      showWeather(weather);
    } else {
      weatherResult.innerHTML = "❌ 查询失败：" + (data.info || "城市不存在");
    }
  } catch (err) {
    weatherResult.innerHTML = "❌ 网络错误，请重试";
    console.error(err);
  }
}

// 渲染天气结果
function showWeather(weather) {
  const html = `
    <p>📍 城市：${weather.city}</p>
    <p>🌤 天气：${weather.weather}</p>
    <p>🌡 温度：${weather.temperature}℃</p>
    <p>💧 湿度：${weather.humidity}%</p>
    <p>💨 风向：${weather.winddirection}</p>
    <p>🍃 风力：${weather.windpower}级</p>
    <p>🕒 更新时间：${weather.reporttime}</p>
  `;
  weatherResult.innerHTML = html;
}