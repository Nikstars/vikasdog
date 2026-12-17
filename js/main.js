// Kennel Vikas-Dog – общи скриптове за всички страници

document.addEventListener("DOMContentLoaded", function () {
    var header = document.getElementById("siteHeader");
    var navToggle = document.getElementById("navToggle");
    var mainNav = document.getElementById("mainNav");
    var backToTop = document.getElementById("backToTop");
    var isEnglish = document.documentElement.lang === "en";
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    initSeason(reduceMotion);

    // Мобилно меню
    navToggle.addEventListener("click", function () {
        var isOpen = mainNav.classList.toggle("open");
        navToggle.classList.toggle("open", isOpen);
        header.classList.toggle("menu-open", isOpen);
        navToggle.setAttribute("aria-expanded", isOpen);
    });

    // Падащо меню „Изложби“ – отваря се с клик (на телефон) или с мишката (на компютър)
    var subItems = document.querySelectorAll(".has-sub");

    function closeSubMenus(except) {
        subItems.forEach(function (item) {
            if (item !== except) {
                item.classList.remove("open");
                item.querySelector(".sub-toggle").setAttribute("aria-expanded", "false");
            }
        });
    }

    subItems.forEach(function (item) {
        var toggle = item.querySelector(".sub-toggle");
        toggle.addEventListener("click", function () {
            var isOpen = item.classList.toggle("open");
            toggle.setAttribute("aria-expanded", isOpen);
            closeSubMenus(item);
        });
    });

    document.addEventListener("click", function (event) {
        if (!event.target.closest(".has-sub")) {
            closeSubMenus(null);
        }
    });

    document.addEventListener("keydown", function (event) {
        if (event.key === "Escape") {
            closeSubMenus(null);
        }
    });

    // Фон на заглавната лента и бутон „нагоре“ при скролиране
    function onScroll() {
        var scrolled = window.scrollY > 60;
        header.classList.toggle("scrolled", scrolled);
        backToTop.classList.toggle("show", window.scrollY > 600);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    // Текуща година във footer-а
    document.getElementById("year").textContent = new Date().getFullYear();

    // Плавно появяване на секциите
    var revealItems = document.querySelectorAll(".reveal");

    if ("IntersectionObserver" in window) {
        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add("visible");
                    entry.target.querySelectorAll("[data-count]").forEach(function (number) {
                        countUp(number, reduceMotion);
                    });
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.15 });

        revealItems.forEach(function (item) {
            observer.observe(item);
        });
    } else {
        revealItems.forEach(function (item) {
            item.classList.add("visible");
        });
    }

    // Галерии с lightbox – всяка група снимки се разглежда отделно
    document.querySelectorAll(".gallery, .ring-strip").forEach(function (list) {
        initLightbox(list.querySelectorAll("a"), isEnglish);
    });

    var worldMap = document.querySelector(".world-map");
    if (worldMap) {
        initGlobe(worldMap, reduceMotion);
    }

    if (!reduceMotion) {
        initPageTransitions();
    }
});

// Глобус: Земята се върти бавно. Когато стигнете до нея, се обръща към България,
// приближава се и от Тополово тръгват линии към всяка държава с наши кучета.
// Всичко е нарисувано с обикновен canvas, без външни библиотеки.
function initGlobe(figure, reduceMotion) {
    var canvas = document.createElement("canvas");
    var context = canvas.getContext("2d");
    var source = figure.querySelector("img");
    if (!context || !source || !window.fetch) {
        return;
    }

    var RAD = Math.PI / 180;
    var HOME = [24.95, 41.92];
    // същият ред като надписите в картата: Македония, Гърция, Сърбия, Румъния, Босна,
    // Украйна, Италия, Германия, Англия, Индия
    var PLACES = [[21.7, 41.6], [22.0, 39.4], [20.9, 44.0], [24.9, 45.9], [17.8, 44.2],
        [31.2, 49.0], [12.6, 42.8], [10.4, 51.1], [-1.5, 52.6], [78.9, 21.5]];
    // къде стои всеки надпис спрямо точката: [отместване x, отместване y, подравняване]
    var OFFSETS = [[-8, 5, "right"], [0, 18, "center"], [0, -10, "center"], [8, -4, "left"], [0, 18, "center"],
        [8, 4, "left"], [-8, 4, "right"], [0, -10, "center"], [0, -10, "center"]];
    var texts = Array.prototype.map.call(figure.querySelectorAll(".map-label"), function (label) {
        return label.textContent;
    });
    var FINAL = { lon: 44, lat: 37 };
    var TURN = 2600;
    var countries = [];
    var width = 0;
    var height = 0;
    var view = { lon: -20, lat: 18, radius: 0, shift: 0 };
    var start = null;
    var from = null;
    var visible = false;
    var running = false;
    var done = false;
    var lastTime = null;

    canvas.className = "world-globe";
    canvas.setAttribute("aria-hidden", "true");

    function ease(t) {
        return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    }

    function clamp(t) {
        return Math.min(Math.max(t, 0), 1);
    }

    // размери и мащаб за крайния, приближен изглед
    function finalRadius() {
        return Math.min(width * 0.92 / 1.12, height * 0.9 / 0.86);
    }

    function smallRadius() {
        return Math.min(width, height) * 0.42;
    }

    function resize() {
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = figure.offsetWidth;
        height = Math.round(width * (width < 600 ? 0.82 : 0.64));
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        canvas.style.height = height + "px";
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        if (done || reduceMotion) {
            view.radius = finalRadius();
            view.shift = 1;
        } else if (start === null) {
            view.radius = smallRadius();
        }
    }

    // ъгъл → точка в пространството, завъртяна към текущия изглед
    function rotate(lon, lat) {
        var l = (lon - view.lon) * RAD;
        var p = lat * RAD;
        var p0 = view.lat * RAD;
        var cp = Math.cos(p);
        return [
            cp * Math.sin(l),
            Math.cos(p0) * Math.sin(p) - Math.sin(p0) * cp * Math.cos(l),
            Math.sin(p0) * Math.sin(p) + Math.cos(p0) * cp * Math.cos(l)
        ];
    }

    function centre() {
        return [width / 2 - view.shift * view.radius * 0.1, height / 2];
    }

    function addRing(ring, c) {
        for (var i = 0; i < ring.length; i += 2) {
            var v = rotate(ring[i], ring[i + 1]);
            var x = v[0];
            var y = v[1];
            // точките от задната страна се „прибират“ до ръба на глобуса
            if (v[2] < 0) {
                var length = Math.sqrt(x * x + y * y) || 1;
                x /= length;
                y /= length;
            }
            x = c[0] + x * view.radius;
            y = c[1] - y * view.radius;
            if (i === 0) {
                context.moveTo(x, y);
            } else {
                context.lineTo(x, y);
            }
        }
        context.closePath();
    }

    function ringVisible(ring) {
        for (var i = 0; i < ring.length; i += 6) {
            if (rotate(ring[i], ring[i + 1])[2] > 0) {
                return true;
            }
        }
        return false;
    }

    function drawCountries(kind, c, fill, stroke) {
        context.beginPath();
        countries.forEach(function (country) {
            if (country[0] === kind) {
                country[1].forEach(function (ring) {
                    if (ringVisible(ring)) {
                        addRing(ring, c);
                    }
                });
            }
        });
        if (fill) {
            context.fillStyle = fill;
            context.fill("evenodd");
        }
        if (stroke) {
            context.strokeStyle = stroke;
            context.lineWidth = 0.6;
            context.stroke();
        }
    }

    function drawGraticule(c) {
        context.beginPath();
        var lon;
        var lat;
        var v;
        var pen;
        for (lon = -180; lon < 180; lon += 20) {
            pen = false;
            for (lat = -80; lat <= 80; lat += 4) {
                v = rotate(lon, lat);
                if (v[2] > 0) {
                    context[pen ? "lineTo" : "moveTo"](c[0] + v[0] * view.radius, c[1] - v[1] * view.radius);
                }
                pen = v[2] > 0;
            }
        }
        for (lat = -60; lat <= 60; lat += 20) {
            pen = false;
            for (lon = -180; lon <= 180; lon += 4) {
                v = rotate(lon, lat);
                if (v[2] > 0) {
                    context[pen ? "lineTo" : "moveTo"](c[0] + v[0] * view.radius, c[1] - v[1] * view.radius);
                }
                pen = v[2] > 0;
            }
        }
        context.strokeStyle = "rgba(239, 233, 220, 0.06)";
        context.lineWidth = 1;
        context.stroke();
    }

    // линия по дъга над земята от Тополово до държавата; progress е от 0 до 1
    function drawRoute(target, progress, c) {
        var a = toVector(HOME);
        var b = toVector(target);
        var angle = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]));
        var steps = Math.max(8, Math.round(angle / RAD));
        var lift = Math.min(0.18, angle * 0.25);
        context.beginPath();
        var pen = false;
        for (var i = 0; i <= steps * progress; i++) {
            var t = i / steps;
            var s1 = Math.sin((1 - t) * angle) / Math.sin(angle);
            var s2 = Math.sin(t * angle) / Math.sin(angle);
            var p = [a[0] * s1 + b[0] * s2, a[1] * s1 + b[1] * s2, a[2] * s1 + b[2] * s2];
            var lon = Math.atan2(p[1], p[0]) / RAD;
            var lat = Math.asin(p[2]) / RAD;
            var v = rotate(lon, lat);
            var h = 1 + lift * Math.sin(Math.PI * t);
            var x = c[0] + v[0] * h * view.radius;
            var y = c[1] - v[1] * h * view.radius;
            if (v[2] > -0.05) {
                context[pen ? "lineTo" : "moveTo"](x, y);
                pen = true;
            } else {
                pen = false;
            }
        }
        context.strokeStyle = "rgba(226, 200, 145, 0.9)";
        context.lineWidth = width < 600 ? 1.2 : 1.6;
        context.lineCap = "round";
        context.stroke();
    }

    function toVector(point) {
        var lon = point[0] * RAD;
        var lat = point[1] * RAD;
        return [Math.cos(lat) * Math.cos(lon), Math.cos(lat) * Math.sin(lon), Math.sin(lat)];
    }

    function dot(point, radius, color, c) {
        var v = rotate(point[0], point[1]);
        if (v[2] <= 0) {
            return null;
        }
        var x = c[0] + v[0] * view.radius;
        var y = c[1] - v[1] * view.radius;
        context.beginPath();
        context.arc(x, y, radius, 0, Math.PI * 2);
        context.fillStyle = color;
        context.fill();
        return [x, y];
    }

    function label(text, x, y, font, color, alpha, align) {
        context.globalAlpha = alpha;
        context.font = font;
        context.textAlign = align || "center";
        context.lineWidth = 4;
        context.strokeStyle = "rgba(11, 14, 12, 0.85)";
        context.lineJoin = "round";
        context.strokeText(text, x, y);
        context.fillStyle = color;
        context.fillText(text, x, y);
        context.globalAlpha = 1;
    }

    function draw(elapsed) {
        var c = centre();
        var small = width < 600;
        context.clearRect(0, 0, width, height);

        // океанът: тъмна сфера с лека светлина горе вляво
        var glow = context.createRadialGradient(c[0] - view.radius * 0.35, c[1] - view.radius * 0.4, view.radius * 0.1, c[0], c[1], view.radius);
        glow.addColorStop(0, "#15271d");
        glow.addColorStop(1, "#0a130e");
        context.beginPath();
        context.arc(c[0], c[1], view.radius, 0, Math.PI * 2);
        context.fillStyle = glow;
        context.fill();
        context.save();
        context.clip();

        drawGraticule(c);
        drawCountries(0, c, "#20362a", "rgba(239, 233, 220, 0.1)");

        // след обръщането към България започват линиите
        var routesTime = elapsed - TURN;
        var fills = [];
        PLACES.forEach(function (place, i) {
            var delay = i === 9 ? 1100 : i * 90;
            var length = i === 9 ? 1500 : 800;
            fills[i] = clamp((routesTime - delay) / length);
        });
        var shown = clamp(routesTime / 1200);
        drawCountries(1, c, "rgba(201, 163, 95, " + (0.15 + 0.7 * shown) + ")", "rgba(226, 200, 145, 0.5)");
        drawCountries(2, c, "#e2c891", null);
        context.restore();

        // линии, точки и надписи
        PLACES.forEach(function (place, i) {
            if (fills[i] > 0) {
                drawRoute(place, ease(fills[i]), c);
            }
        });
        PLACES.forEach(function (place, i) {
            if (fills[i] >= 1) {
                var point = dot(place, small ? 2.5 : 3.5, "#e2c891", c);
                var alpha = clamp((routesTime - (i === 9 ? 2600 : i * 90 + 800)) / 400);
                if (point && i === 9) {
                    label(texts[9], point[0], point[1] - 16, "500 " + (small ? 20 : 26) + "px 'Playfair Display', serif", "#e2c891", alpha);
                    label(texts[10], point[0], point[1] + 28, "600 " + (small ? 11 : 14) + "px Jost, sans-serif", "#c9a35f", alpha);
                } else if (point && !small) {
                    label(texts[i], point[0] + OFFSETS[i][0], point[1] + OFFSETS[i][1], "600 13px Jost, sans-serif", "#efe9dc", alpha, OFFSETS[i][2]);
                }
            }
        });
        var home = dot(HOME, small ? 4 : 5.5, "#e2c891", c);
        if (home && shown > 0) {
            label(texts[11], home[0] + (small ? 8 : 12), home[1] + (small ? 18 : 24), "500 " + (small ? 16 : 24) + "px 'Playfair Display', serif", "#e2c891", shown, "left");
        }
    }

    function frame(time) {
        if (!running) {
            return;
        }
        var step = lastTime === null ? 16 : Math.min(time - lastTime, 50);
        lastTime = time;
        var elapsed = 0;

        if (start === null) {
            // бавно въртене, докато чака
            view.lon = (view.lon + step * 0.008) % 360;
        } else {
            elapsed = time - start;
            var t = ease(clamp(elapsed / TURN));
            var deltaLon = ((FINAL.lon - from.lon) % 360 + 540) % 360 - 180;
            view.lon = from.lon + deltaLon * t;
            view.lat = from.lat + (FINAL.lat - from.lat) * t;
            view.radius = from.radius + (finalRadius() - from.radius) * t;
            view.shift = t;
            if (elapsed > TURN + 3200) {
                done = true;
                running = false;
            }
        }
        draw(elapsed);
        if (running) {
            requestAnimationFrame(frame);
        }
    }

    function run() {
        if (!running && !done) {
            running = true;
            lastTime = null;
            requestAnimationFrame(frame);
        }
    }

    fetch(source.src.replace("world-land.svg", "globe.json")).then(function (response) {
        return response.json();
    }).then(function (data) {
        countries = data;
        figure.insertBefore(canvas, figure.firstChild);
        figure.classList.add("globe");
        resize();

        if (reduceMotion || !("IntersectionObserver" in window)) {
            view.lon = FINAL.lon;
            view.lat = FINAL.lat;
            done = true;
            resize();
            draw(1e9);
        } else {
            // въртене само докато се вижда; обръщане към България, когато е в средата на екрана
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
                if (visible) {
                    run();
                } else if (start === null) {
                    running = false;
                }
            }).observe(figure);
            var trigger = new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting && start === null) {
                    trigger.disconnect();
                    from = { lon: view.lon, lat: view.lat, radius: view.radius };
                    start = performance.now();
                    run();
                }
            }, { threshold: 0.55 });
            trigger.observe(figure);
        }

        window.addEventListener("resize", function () {
            resize();
            if (done) {
                draw(1e9);
            }
        });

        // с мишката глобусът може да се завърта, след като анимацията свърши
        var drag = null;
        canvas.addEventListener("pointerdown", function (event) {
            if (done && event.pointerType === "mouse") {
                drag = { x: event.clientX, y: event.clientY, lon: view.lon, lat: view.lat };
                canvas.setPointerCapture(event.pointerId);
                canvas.classList.add("dragging");
            }
        });
        canvas.addEventListener("pointermove", function (event) {
            if (drag) {
                var degrees = 120 / view.radius;
                view.lon = drag.lon - (event.clientX - drag.x) * degrees * 0.6;
                view.lat = Math.max(-60, Math.min(70, drag.lat + (event.clientY - drag.y) * degrees * 0.6));
                draw(1e9);
            }
        });
        canvas.addEventListener("pointerup", function () {
            drag = null;
            canvas.classList.remove("dragging");
        });
    });
}

// Зимен (коледен) вид: класът season-winter се слага от js/season.js
function initSeason(reduceMotion) {
    if (!document.documentElement.classList.contains("season-winter")) {
        return;
    }

    // текстове, които имат зимен вариант (data-winter-text)
    document.querySelectorAll("[data-winter-text]").forEach(function (element) {
        element.textContent = element.getAttribute("data-winter-text");
    });

    if (!reduceMotion) {
        document.querySelectorAll(".hero, .page-hero").forEach(startSnow);
    }
}

// Лек сняг над голямата снимка в началото на страницата
function startSnow(area) {
    var canvas = document.createElement("canvas");
    var context = canvas.getContext("2d");
    var flakes = [];
    var width = 0;
    var height = 0;
    var running = false;

    if (!context) {
        return;
    }
    canvas.className = "snow";
    canvas.setAttribute("aria-hidden", "true");
    area.appendChild(canvas);

    function resize() {
        var ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = area.offsetWidth;
        height = area.offsetHeight;
        canvas.width = width * ratio;
        canvas.height = height * ratio;
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        // по-малко снежинки на малък екран
        var count = Math.round(Math.min(110, width * height / 11000));
        flakes = [];
        for (var i = 0; i < count; i++) {
            flakes.push(newFlake(true));
        }
    }

    function newFlake(anywhere) {
        var size = Math.random();
        return {
            x: Math.random() * width,
            y: anywhere ? Math.random() * height : -10,
            r: 0.8 + size * 2.4,
            speed: 0.25 + size * 0.9,
            drift: Math.random() * Math.PI * 2,
            alpha: 0.35 + size * 0.5
        };
    }

    function frame() {
        if (!running) {
            return;
        }
        context.clearRect(0, 0, width, height);
        flakes.forEach(function (flake, index) {
            flake.drift += 0.01;
            flake.y += flake.speed;
            flake.x += Math.sin(flake.drift) * 0.35;
            if (flake.y > height + 10) {
                flakes[index] = newFlake(false);
            }
            context.beginPath();
            context.fillStyle = "rgba(255, 255, 255, " + flake.alpha + ")";
            context.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
            context.fill();
        });
        requestAnimationFrame(frame);
    }

    resize();
    window.addEventListener("resize", resize);

    // снегът спира, когато снимката не се вижда, за да не товари телефона
    if ("IntersectionObserver" in window) {
        new IntersectionObserver(function (entries) {
            var visible = entries[0].isIntersecting;
            if (visible && !running) {
                running = true;
                requestAnimationFrame(frame);
            } else if (!visible) {
                running = false;
            }
        }).observe(area);
    } else {
        running = true;
        requestAnimationFrame(frame);
    }
}

// Брояч: числото „нараства“ от 0 до стойността в data-count
function countUp(element, instant) {
    var target = parseInt(element.getAttribute("data-count"), 10);
    var duration = 1600;
    var start = null;

    if (instant) {
        element.textContent = target;
        return;
    }

    function step(time) {
        if (start === null) {
            start = time;
        }
        var progress = Math.min((time - start) / duration, 1);
        // забавяне към края (ease-out)
        var eased = 1 - Math.pow(1 - progress, 3);
        element.textContent = Math.round(target * eased);

        if (progress < 1) {
            requestAnimationFrame(step);
        }
    }

    element.textContent = "0";
    requestAnimationFrame(step);
}

// Отпечатък от лапа на голямо куче: широка възглавничка, четири пръста и нокти
var PAW_SVG = '<svg viewBox="-2 -3 68 68">' +
    '<path d="M32 63c-5 0-7-2.5-11-2.5-5.5 0-9.5-3.5-9.5-9.5 0-10.5 9.5-19.5 20.5-19.5s20.5 9 20.5 19.5c0 6-4 9.5-9.5 9.5-4 0-6 2.5-11 2.5z"/>' +
    '<g transform="rotate(-27 11 28)"><ellipse cx="11" cy="29" rx="6.6" ry="8.6"/>' +
    '<path d="M8.6 21.5 11 13.5 13.4 21.5z"/>' +
    '</g>' +
    '<g transform="rotate(-9 23 15)"><ellipse cx="23" cy="16" rx="7" ry="9.4"/>' +
    '<path d="M20.6 8 23 -0.5 25.4 8z"/>' +
    '</g>' +
    '<g transform="rotate(9 41 15)"><ellipse cx="41" cy="16" rx="7" ry="9.4"/>' +
    '<path d="M38.6 8 41 -0.5 43.4 8z"/>' +
    '</g>' +
    '<g transform="rotate(27 53 28)"><ellipse cx="53" cy="29" rx="6.6" ry="8.6"/>' +
    '<path d="M50.6 21.5 53 13.5 55.4 21.5z"/>' +
    '</g>' +
    '</svg>';

// Следа от лапи през екрана по плавна дъга, сякаш куче минава отляво надясно
function buildPawTrail(curtain) {
    var width = window.innerWidth;
    var height = window.innerHeight;
    var count = 9;
    // дъгата е квадратична крива на Безие: начало, контролна точка, край
    var p0 = { x: width * 0.06, y: height * 0.84 };
    var p1 = { x: width * 0.42, y: height * 0.05 };
    var p2 = { x: width * 0.94, y: height * 0.5 };

    // на висок екран (телефон) следата върви нагоре с лека дъга надясно
    if (height > width) {
        p0 = { x: width * 0.18, y: height * 0.94 };
        p1 = { x: width * 1.05, y: height * 0.5 };
        p2 = { x: width * 0.3, y: height * 0.06 };
    }
    // колко встрани от пътя стъпва всяка лапа
    var stride = Math.min(width, height) * 0.018;
    var html = "";

    for (var i = 0; i < count; i++) {
        var t = (i + 0.5) / count;
        var u = 1 - t;
        var x = u * u * p0.x + 2 * u * t * p1.x + t * t * p2.x;
        var y = u * u * p0.y + 2 * u * t * p1.y + t * t * p2.y;
        // посоката на движение в тази точка (производна на кривата)
        var dx = 2 * u * (p1.x - p0.x) + 2 * t * (p2.x - p1.x);
        var dy = 2 * u * (p1.y - p0.y) + 2 * t * (p2.y - p1.y);
        var angle = Math.atan2(dy, dx);
        // лява и дясна лапа се редуват встрани от пътя
        var side = i % 2 === 0 ? -1 : 1;
        x -= Math.sin(angle) * side * stride;
        y += Math.cos(angle) * side * stride;
        var rotation = angle * 180 / Math.PI + 90;

        html += '<span class="paw-step" style="left:' + Math.round(x) + 'px;top:' + Math.round(y) +
            'px;transform:rotate(' + Math.round(rotation) + 'deg)">' +
            PAW_SVG.replace("<svg", '<svg style="animation-delay:' + (i * 30) + 'ms"') + '</span>';
    }

    curtain.innerHTML = html;
}

// Следа от лапи при преминаване към друга страница от сайта
function initPageTransitions() {
    var curtain = document.createElement("div");

    curtain.className = "page-curtain";
    curtain.setAttribute("aria-hidden", "true");
    document.body.appendChild(curtain);

    document.querySelectorAll("a[href]").forEach(function (link) {
        link.addEventListener("click", function (event) {
            var href = link.getAttribute("href");
            var isInternalPage = /\.html(#.*)?$/.test(href) && !/^https?:/.test(href);

            // нов раздел, Ctrl/Cmd клик или връзка към котва – без завеса
            if (!isInternalPage || link.target === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) {
                return;
            }

            event.preventDefault();
            buildPawTrail(curtain);
            curtain.classList.add("active");
            setTimeout(function () {
                window.location.href = link.href;
            }, 450);
        });
    });

    // при връщане с бутона „Назад“ браузърът може да покаже старата страница – махаме следата
    window.addEventListener("pageshow", function () {
        curtain.classList.remove("active");
        curtain.innerHTML = "";
    });
}

function initLightbox(links, isEnglish) {
    var current = 0;
    var lightbox = document.createElement("div");

    lightbox.className = "lightbox";
    lightbox.setAttribute("role", "dialog");
    lightbox.setAttribute("aria-modal", "true");
    lightbox.innerHTML =
        '<button type="button" class="lightbox-close" aria-label="' + (isEnglish ? "Close" : "Затвори") + '">&times;</button>' +
        '<button type="button" class="lightbox-prev" aria-label="' + (isEnglish ? "Previous" : "Предишна") + '">&#8592;</button>' +
        '<figure><img alt=""><figcaption></figcaption></figure>' +
        '<button type="button" class="lightbox-next" aria-label="' + (isEnglish ? "Next" : "Следваща") + '">&#8594;</button>';
    document.body.appendChild(lightbox);

    var image = lightbox.querySelector("img");
    var caption = lightbox.querySelector("figcaption");

    // новата снимка се показва плавно, след като се зареди
    image.addEventListener("load", function () {
        image.classList.remove("switching");
    });

    function show(index) {
        // въртене в кръг – след последната снимка идва първата
        current = (index + links.length) % links.length;
        var thumb = links[current].querySelector("img");
        image.classList.add("switching");
        image.src = links[current].getAttribute("href");
        image.alt = thumb.alt;
        caption.textContent = (current + 1) + " / " + links.length + " – " + thumb.alt;
    }

    function open(index) {
        show(index);
        lightbox.classList.add("open");
        document.body.classList.add("no-scroll");
    }

    function close() {
        lightbox.classList.remove("open");
        document.body.classList.remove("no-scroll");
        links[current].focus();
    }

    links.forEach(function (link, index) {
        link.addEventListener("click", function (event) {
            event.preventDefault();
            open(index);
        });
    });

    lightbox.querySelector(".lightbox-close").addEventListener("click", close);
    lightbox.querySelector(".lightbox-prev").addEventListener("click", function () {
        show(current - 1);
    });
    lightbox.querySelector(".lightbox-next").addEventListener("click", function () {
        show(current + 1);
    });

    // Клик извън снимката затваря прозореца
    lightbox.addEventListener("click", function (event) {
        if (event.target === lightbox) {
            close();
        }
    });

    document.addEventListener("keydown", function (event) {
        if (!lightbox.classList.contains("open")) {
            return;
        }

        switch (event.key) {
            case "Escape":
                close();
                break;
            case "ArrowLeft":
                show(current - 1);
                break;
            case "ArrowRight":
                show(current + 1);
                break;
        }
    });
}
