// ================= ЗАГРУЗКА С ПОВТОРАМИ =================
// Картинки, данные и библиотеки мини-игр. Запрос на мобильной сети обрывается,
// а браузер сам второй раз не просит: одна потерянная картинка оставляла игру
// сломанной до перезапуска (журнал похоти, рамка-пирог, корпус аппарата, облако
// зависти; docs/traps.md, п. 200). Здесь — одна попытка за другой с паузой, а
// ждёт всё это покров перехода (src/core/mg-veil.js, MAX_HOLD).
//
// Обещание отклоняется, только когда попытки кончились: сети нет совсем. Кто
// запоминает обещание, на отказе обязан его забыть — иначе следующий вход в
// игру получит старый отказ, а не новую попытку.
const PicLoad = {
    // Пауза перед повтором: 0.5, 1 и дальше по 2 с — всего секунд пятнадцать.
    // Длиннее пауза — лишнее ожидание под покровом, когда сеть уже вернулась.
    TRIES: 10, RETRY: 500, RETRY_MAX: 2000,

    async again(once) {
        for (let n = 1; ; n++) {
            try { return await once(); } catch (e) {
                if (n >= this.TRIES) throw e;
                await new Promise(r => setTimeout(r, Math.min(this.RETRY_MAX, this.RETRY * 2 ** (n - 1))));
            }
        }
    },

    // Картинка: обещание готового Image.
    img(url) {
        return this.again(() => new Promise((res, rej) => {
            const im = new Image();
            im.onload = () => res(im);
            im.onerror = () => rej(new Error('не загрузилось: ' + url));
            im.src = url;
        }));
    },
    json(url) {
        return this.again(() => fetch(url).then((r) => {
            if (!r.ok) throw new Error('не загрузилось: ' + url);
            return r.json();
        }));
    },
    // Библиотека: после ошибки нужен новый узел, старый второй раз не грузит.
    script(url) {
        return this.again(() => new Promise((res, rej) => {
            const el = document.createElement('script');
            el.onload = () => res();
            el.onerror = () => { el.remove(); rej(new Error('не загрузилось: ' + url)); };
            el.src = url;
            document.head.appendChild(el);
        }));
    }
};
