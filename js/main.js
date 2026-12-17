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
        initDotMap(worldMap, reduceMotion);
    }

    if (!reduceMotion) {
        initPageTransitions();
    }
});

// Карта от точки: сушата е от бледи точки, държавите с наши кучета светят в златисто.
// Когато картата се покаже, точките се появяват на вълна от Тополово навън.
function initDotMap(figure, reduceMotion) {
    var source = figure.querySelector("img");
    var canvas = document.createElement("canvas");
    var context = canvas.getContext("2d");
    var home = { x: 370, y: 249 };
    var mapWidth = 1000;
    var mapHeight = 718;
    var dots = [];
    var step = 0;
    var startTime = null;
    var maxDistance = 1;
    var WAVE = 1900;
    var FADE = 500;
    var instant = reduceMotion || !("IntersectionObserver" in window);

    if (!context || !source) {
        return;
    }
    canvas.className = "world-dots";
    canvas.setAttribute("aria-hidden", "true");

    // разстояние до Тополово определя кога се появява всеки надпис
    figure.querySelectorAll(".map-label").forEach(function (label) {
        var x = parseFloat(label.getAttribute("x"));
        var y = parseFloat(label.getAttribute("y"));
        var distance = Math.sqrt((x - home.x) * (x - home.x) + (y - home.y) * (y - home.y));
        label.style.setProperty("--d", (distance / 620 * WAVE / 1000).toFixed(2) + "s");
    });

    var picture = new Image();
    picture.onload = function () {
        var sample = document.createElement("canvas");
        sample.width = mapWidth;
        sample.height = mapHeight;
        var sampleContext = sample.getContext("2d");
        sampleContext.drawImage(picture, 0, 0, mapWidth, mapHeight);
        var pixels = sampleContext.getImageData(0, 0, mapWidth, mapHeight).data;

        function kindAt(x, y) {
            var i = (Math.round(y) * mapWidth + Math.round(x)) * 4;
            if (pixels[i + 3] < 128) {
                return 0;
            }
            // картата е прекоцветена: синьо = България, зелено = държава с наши кучета, червено = суша
            if (pixels[i + 2] > 128) {
                return 3;
            }
            return pixels[i + 1] > 128 ? 2 : 1;
        }

        function buildDots() {
            var newStep = figure.offsetWidth < 600 ? 9 : 6.5;
            if (newStep === step) {
                return;
            }
            step = newStep;
            dots = [];
            maxDistance = 1;
            var row = 0;
            for (var y = step / 2; y < mapHeight; y += step * 0.87, row++) {
                for (var x = (row % 2 ? step / 2 : 0) + step / 2; x < mapWidth; x += step) {
                    var kind = kindAt(x, y);
                    if (kind) {
                        var distance = Math.sqrt((x - home.x) * (x - home.x) + (y - home.y) * (y - home.y));
                        maxDistance = Math.max(maxDistance, distance);
                        dots.push({ x: x, y: y, kind: kind, distance: distance });
                    }
                }
            }
        }

        function draw(time) {
            var width = figure.offsetWidth;
            var height = width * mapHeight / mapWidth;
            var ratio = Math.min(window.devicePixelRatio || 1, 2);
            var scale = width / mapWidth;
            var elapsed = instant ? Infinity : (startTime === null ? -1 : time - startTime);
            var radius = Math.max(step * 0.24 * scale, 1);

            if (canvas.width !== Math.round(width * ratio)) {
                canvas.width = Math.round(width * ratio);
                canvas.height = Math.round(height * ratio);
            }
            context.setTransform(ratio, 0, 0, ratio, 0, 0);
            context.clearRect(0, 0, width, height);

            dots.forEach(function (dot) {
                var appear = Math.min(Math.max((elapsed - dot.distance / maxDistance * WAVE) / FADE, 0), 1);
                if (appear === 0) {
                    return;
                }
                var x = dot.x * scale;
                var y = dot.y * scale;
                // по краищата картата избледнява
                var edge = Math.min(dot.x / 80, (mapWidth - dot.x) / 80, dot.y / 60, (mapHeight - dot.y) / 90, 1);
                if (dot.kind === 1) {
                    context.fillStyle = "rgba(239, 233, 220, " + (0.2 * appear * edge) + ")";
                    context.fillRect(x - radius * 0.8, y - radius * 0.8, radius * 1.6, radius * 1.6);
                } else {
                    context.fillStyle = dot.kind === 3 ?
                        "rgba(226, 200, 145, " + appear + ")" :
                        "rgba(201, 163, 95, " + (0.9 * appear * edge) + ")";
                    context.beginPath();
                    context.arc(x, y, radius * (0.6 + 0.5 * appear), 0, Math.PI * 2);
                    context.fill();
                }
            });

            if (startTime !== null && elapsed < WAVE + FADE) {
                requestAnimationFrame(draw);
            }
        }

        buildDots();
        figure.insertBefore(canvas, figure.firstChild);
        figure.classList.add("dotted");

        draw(0);
        if (!instant) {
            var observer = new IntersectionObserver(function (entries) {
                if (entries[0].isIntersecting) {
                    observer.disconnect();
                    requestAnimationFrame(function (time) {
                        startTime = time;
                        draw(time);
                    });
                }
            }, { threshold: 0.15 });
            observer.observe(figure);
        }

        window.addEventListener("resize", function () {
            buildDots();
            if (startTime === null) {
                draw(0);
            } else {
                requestAnimationFrame(draw);
            }
        });
    };
    // същата карта, но с чисти цветове и без контури, за да се различават областите
    fetch(source.src).then(function (response) {
        return response.text();
    }).then(function (svg) {
        svg = svg.replace(/<style>[\s\S]*?<\/style>/, "<style>.l{fill:#f00}.o{fill:#0f0}.h{fill:#00f}path{stroke:none}</style>");
        picture.src = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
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

    // снимки със зимен заместител (за да не се повтаря снимката от началото)
    document.querySelectorAll("[data-winter-src]").forEach(function (image) {
        image.src = image.getAttribute("data-winter-src");
        image.alt = image.getAttribute("data-winter-alt") || image.alt;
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
