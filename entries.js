// =============================================================
// entries.js —— 照片、日记和语录的内容清单
//
// 【添加记录】复制下面的示例到文件下方 entries 数组中：
// 删除每行开头的 //，并给每条记录填写一个不重复的 id。
// 记录之间用逗号分隔；日期建议以 YYYY-MM-DD 开头。
// type: "photo" 是照片，"text" 是日记，"quote" 是语录。
// tag 是标签，网站会用它生成筛选按钮。
//
// 【写日记】正文用一对反引号包住，可以直接按回车换行，
// 空一行就是分段。不要把普通单引号或中文引号当作反引号。
// Windows 常见键盘：切换到英文输入状态，按数字 1 左边、
// Esc 下方的键，不要按 Shift。键盘布局不同的话也可以复制：
// `  `  `  `  `  `  `  `  `  `  `  `  `  `  `  `
// 注意：这里只需复制一个符号，分别放在正文开头和结尾。
// 正文里如果要写反引号，请在它前面加反斜杠：\`
// 如果要写 ${，请写成 \${，避免被当作程序内容。
//
// 【日记示例】
// {
//     id: 20,
//     type: "text",
//     date: "2026-08-27 今天的碎碎念",
//     text: `今天又走到那个路口，风很大。
// 直接按回车就可以换行。
//
// 空一行，就可以开始新的段落。`,
//     tag: "日常"
// },
//
// 【语录示例】
// {
//     id: 21,
//     type: "quote",
//     date: "2026-08-27 摘抄",
//     text: `我们终将相遇，在更好的时光里。`,
//     tag: "日常"
// },
// =============================================================

const entries = [
    {
        id: 1,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/2026052008040.webp",
        date: "2026-05-20 好远的地方",
        tag: "Daily"
    },
    {
        id: 2,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG20260522185255.webp",
        date: "2026-05-21 好远的地方",
        tag: "Daily"
    },
    {
        id: 3,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG20260522185334.jpg",
        date: "2026-05-21 好远的地方",
        tag: "Daily"
    },
    {
        id: 4,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG20260522200401.jpg",
        date: "2026-05-22 好远的地方",
        tag: "Daily"
    },
    {
        id: 5,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG20260522200837.jpg",
        date: "2026-05-22 好远的地方",
        tag: "Daily"
    },
    {
        id: 6,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG20260523180134.jpg",
        date: "2026-05-23 好远的地方",
        tag: "Daily"
    },
    {
        id: 7,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/1786435114416.webp",
        date: "2026-08-05 好的太阳",
        tag: "Daily"
    },
    {
        id: 8,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG20260520053906.webp",
        date: "2026-08-07 McDonald's",
        tag: "Daily"
    },
    {
        id: 9,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/1280_1280.jpeg",
        date: "2026-08-08 哈尔的移动城堡",
        tag: "电影"
    },
    {
        id: 10,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/20260730.jpg",
        date: "2026-08-10 蓝调时刻",
        tag: "蓝调时刻"
    },
    {
        id: 11,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/260814.webp",
        date: "2026-08-14 蓝调时刻",
        tag: "蓝调时刻"
    },
    {
        id: 12,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/1786784568785.webp",
        date: "2026-08-15 神人吐槽",
        tag: "Daily"
    },
    {
        id: 13,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG2022.webp",
        date: "2026-08-27 过去的过去",
        tag: "Daily"
    },
    {
        id: 14,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/20260827.webp",
        date: "2026-08-27 原来是你",
        tag: "Daily"
    },
    {
        id: 15,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/20260308.webp",
        date: "2026-08-27 也曾拥有",
        tag: "Daily"
    },
    {  
        id: 19,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io/images/1788275409044.webp",
        date: "2026-09-01 ",
        tag: "Daily"
    },
        {
        id: 20,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20261117212217_29_252.jpg",
        date: "2026-10-12 澳门｜澳门街巷里，欧式建筑与老旧居民楼交错相映",
        tag: "Daily"
    },
    {
        id: 21,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20261117212217_30_252.jpg",
        date: "2026-10-14 表情包｜左脑没有正确的想法，右脑也没有剩下什么",
        tag: "Daily"
    },
    {
        id: 22,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20261117212217_31_252.jpg",
        date: "2026-10-09 罗小黑｜罗小黑静静待在桌面上，陪伴平凡的日常",
        tag: "Daily"
    },
    {
        id: 23,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20261117212217_32_252.jpg",
        date: "2026-11-04 生日｜点亮生日蜡烛，为别人的生日留下温暖记忆",
        tag: "Daily"
    },
    {
        id: 24,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20261117212217_33_252.jpg",
        date: "2026-09-07 湖畔｜夕阳下的摩天轮很美，只可惜缺少同行的人",
        tag: "Daily"
    },
    {
        id: 25,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/%E5%BE%AE%E4%BF%A1%E5%9B%BE%E7%89%87_20261117212217_34_252.jpg",
        date: "2026-11-17 嘿咻｜嘿咻静静待在身边，成为一个小小的陪伴",
        tag: "Daily"
    },
    {
        id: 26,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG_20261221_012023.webp",
        date: "2026-12-04 屏幕前的咖啡",
        tag: "Daily"
    },
    {
        id: 27,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG_20261221_011949.webp",
        date: "2026-12-09 午后柠檬饮",
        tag: "Daily"
    },
    {
        id: 28,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/IMG_20261221_011851.webp",
        date: "2026-12-13 深夜车厘子",
        tag: "Daily"
    },
    {
        id: 29,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/20261217.webp",
        date: "2026-12-17 初雪苹果糖",
        tag: "Daily"
    },
    {
        id: 30,
        type: "photo",
        url: "https://cdn.jsdelivr.net/gh/Yu-zi-fei/Yu-zi-fei.github.io@main/images/20261221.webp",
        date: "2026-12-21 我的十二月",
        tag: "Daily"
    }
];
