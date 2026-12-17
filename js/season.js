// Kennel Vikas-Dog – зимен (коледен) вид на сайта
// Зарежда се в <head>, преди страницата да се покаже, за да няма „премигване“.
// Включва се сам между тези дати всяка година (месец-ден):
var WINTER_START = "12-01";
var WINTER_END = "01-07";
// За преглед по всяко време: ?season=winter към адреса, а ?season=off го изключва.

(function () {
    var root = document.documentElement;
    var forced = window.location.search.match(/[?&]season=(winter|off)/);
    var now = new Date();
    var today = ("0" + (now.getMonth() + 1)).slice(-2) + "-" + ("0" + now.getDate()).slice(-2);
    // периодът минава през Нова година, затова е „след началото ИЛИ преди края“
    var winter = forced ? forced[1] === "winter" : (today >= WINTER_START || today <= WINTER_END);

    if (winter) {
        root.classList.add("season-winter");
    }

    // Начална страница: зарежда предварително голямата снимка за сезона
    var heroPath = root.getAttribute("data-hero");
    if (!heroPath) {
        return;
    }
    var name = heroPath + (winter ? "viking-snow" : "viking");
    [
        ["-large.jpg", "(min-width: 1025px) and (min-aspect-ratio: 4001/3000)"],
        ["-medium.jpg", "(max-width: 1024px) and (min-aspect-ratio: 4001/3000)"],
        ["-portrait.jpg", "(max-aspect-ratio: 4/3)"]
    ].forEach(function (item) {
        var link = document.createElement("link");
        link.rel = "preload";
        link.as = "image";
        link.href = name + item[0];
        link.media = item[1];
        link.setAttribute("fetchpriority", "high");
        document.head.appendChild(link);
    });
})();
