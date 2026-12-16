/* BASE DE APARELHOS — parte 3: ASUS, ROG Phone, Infinix, Tecno, Lenovo, ZTE, Nubia, Sony, Pixel, LG, Nokia e outras marcas
 * Formato: Nome | nível | Hz máx. | tela (pol.) | RAM (GB) | apelidos  — ver devices-1.js
 * Valores aproximados; o usuário pode corrigir RAM/Hz/nível na tela.
 * Marcas que não têm botão próprio ficam no grupo "Outras" (group: 'Outras').
 */
(function () {
  var J = (window.JS = window.JS || {});
  J.dbRaw = J.dbRaw || [];

  J.dbRaw.push({ brand: 'ASUS', text: [
    '# Zenfone',
    'Zenfone Max M1|1|60|5.5|3',
    'Zenfone Max Plus M1|1|60|5.7|3/4',
    'Zenfone Max Pro M1|2|60|6.0|3/4/6',
    'Zenfone Max M2|1|60|6.3|3/4',
    'Zenfone Max Pro M2|2|60|6.3|4/6',
    'Zenfone Max Shot|1|60|6.2|3/4',
    'Zenfone 5Z|3|60|6.2|6/8',
    'Zenfone 6|4|60|6.4|6/8',
    'Zenfone 7|4|90|6.7|6/8',
    'Zenfone 7 Pro|4|90|6.7|8',
    'Zenfone 8|5|120|5.9|8/16',
    'Zenfone 8 Flip|5|90|6.7|8',
    'Zenfone 9|5|120|5.9|8/16',
    'Zenfone 10|5|144|5.9|8/16',
    'Zenfone 11 Ultra|5|120|6.8|12/16',
    'Zenfone 12 Ultra|5|144|6.8|12/16'
  ].join('\n') });

  J.dbRaw.push({ brand: 'ROG Phone', text: [
    '# ROG Phone',
    'ROG Phone|4|90|6.0|8',
    'ROG Phone II|5|120|6.6|8/12',
    'ROG Phone 3|5|144|6.6|8/12/16',
    'ROG Phone 5|5|144|6.8|8/12/16',
    'ROG Phone 5s|5|144|6.8|8/12/16',
    'ROG Phone 5s Pro|5|144|6.8|18',
    'ROG Phone 6|5|165|6.8|12/16',
    'ROG Phone 6 Pro|5|165|6.8|18',
    'ROG Phone 6D|5|165|6.8|12/16',
    'ROG Phone 6D Ultimate|5|165|6.8|16',
    'ROG Phone 7|5|165|6.8|12/16',
    'ROG Phone 7 Ultimate|5|165|6.8|16',
    'ROG Phone 8|5|165|6.8|12/16',
    'ROG Phone 8 Pro|5|165|6.8|16/24',
    'ROG Phone 9|5|185|6.8|12/16',
    'ROG Phone 9 Pro|5|185|6.8|16/24'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Infinix', text: [
    '# Infinix Smart',
    'Infinix Smart 5|1|60|6.8|2/3',
    'Infinix Smart 6|1|60|6.6|2/3',
    'Infinix Smart 7|1|60|6.6|2/3/4',
    'Infinix Smart 8|1|90|6.6|3/4',
    'Infinix Smart 9|1|90|6.7|3/4',
    'Infinix Smart 10|1|90|6.7|4',
    '# Infinix Hot',
    'Infinix Hot 8|1|60|6.5|2/3',
    'Infinix Hot 9|1|60|6.8|3/4',
    'Infinix Hot 9 Play|1|60|6.8|2/3/4',
    'Infinix Hot 10|1|90|6.8|4',
    'Infinix Hot 10 Play|1|60|6.8|2/3/4',
    'Infinix Hot 10S|1|90|6.8|4/6',
    'Infinix Hot 11|1|60|6.6|4',
    'Infinix Hot 11S|2|90|6.8|4/6',
    'Infinix Hot 12|2|90|6.8|4',
    'Infinix Hot 12 Play|1|60|6.8|4',
    'Infinix Hot 12i|1|60|6.6|4',
    'Infinix Hot 20|1|90|6.8|4',
    'Infinix Hot 20 5G|3|120|6.8|4/6',
    'Infinix Hot 20i|1|60|6.6|4',
    'Infinix Hot 20 Play|1|90|6.8|4',
    'Infinix Hot 30|2|90|6.8|4/8',
    'Infinix Hot 30i|1|60|6.6|4/8',
    'Infinix Hot 30 Play|1|90|6.8|4/8',
    'Infinix Hot 40|2|90|6.8|8',
    'Infinix Hot 40i|1|90|6.6|4/8',
    'Infinix Hot 40 Pro|3|120|6.8|8',
    'Infinix Hot 50|2|120|6.8|4/8',
    'Infinix Hot 50i|1|90|6.7|4/8',
    'Infinix Hot 50 Pro|3|120|6.78|8',
    '# Infinix Note',
    'Infinix Note 8|2|60|6.9|4/6',
    'Infinix Note 10|2|60|6.9|4/6/8',
    'Infinix Note 10 Pro|3|90|6.95|8',
    'Infinix Note 11|2|60|6.7|4/6',
    'Infinix Note 11 Pro|3|120|6.95|8',
    'Infinix Note 12|2|60|6.7|4/6/8',
    'Infinix Note 12 Pro|3|120|6.7|8',
    'Infinix Note 12 VIP|3|120|6.7|8',
    'Infinix Note 30|3|120|6.78|8',
    'Infinix Note 30 Pro|3|120|6.67|8',
    'Infinix Note 30 VIP|4|120|6.67|8/12',
    'Infinix Note 40|3|120|6.78|8',
    'Infinix Note 40 Pro|3|120|6.78|8/12',
    '# Infinix Zero e GT',
    'Infinix Zero 5G|3|120|6.7|8',
    'Infinix Zero 20|3|60|6.7|8',
    'Infinix Zero 30 5G|4|144|6.78|8/12',
    'Infinix Zero 40 5G|4|144|6.78|8/12',
    'Infinix Zero Ultra|4|120|6.8|8',
    'Infinix GT 10 Pro|4|120|6.67|8',
    'Infinix GT 20 Pro|4|144|6.78|8/12',
    'Infinix GT 30 Pro|4|144|6.78|8/12'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Tecno', text: [
    '# Tecno Spark',
    'Tecno Spark 5|1|60|6.6|2/3',
    'Tecno Spark 6|1|60|6.8|4',
    'Tecno Spark 6 Go|1|60|6.5|2/3',
    'Tecno Spark 7|1|90|6.5|4',
    'Tecno Spark 7 Pro|2|90|6.6|4/6',
    'Tecno Spark 8|1|60|6.6|4',
    'Tecno Spark 8C|1|60|6.6|4',
    'Tecno Spark 8P|2|90|6.6|4/6',
    'Tecno Spark 9|1|90|6.6|4',
    'Tecno Spark 9 Pro|2|90|6.8|4',
    'Tecno Spark 10|1|90|6.6|4/8',
    'Tecno Spark 10C|1|90|6.6|4/8',
    'Tecno Spark 10 Pro|2|90|6.8|8',
    'Tecno Spark 20|2|90|6.6|8',
    'Tecno Spark 20C|1|90|6.6|4/8',
    'Tecno Spark 20 Pro|2|120|6.8|8',
    'Tecno Spark 20 Pro+|3|120|6.78|8',
    'Tecno Spark 30|2|90|6.78|8',
    'Tecno Spark 30C|1|90|6.67|4/8',
    'Tecno Spark 30 Pro|3|120|6.78|8',
    'Tecno Spark 40|2|90|6.78|8',
    'Tecno Spark 40 Pro|3|120|6.78|8',
    'Tecno Spark Go 2024|1|90|6.67|4',
    '# Tecno Camon',
    'Tecno Camon 15|2|60|6.6|4',
    'Tecno Camon 16|2|60|6.8|4/6',
    'Tecno Camon 17|2|90|6.6|4/6',
    'Tecno Camon 18|2|90|6.8|4/6',
    'Tecno Camon 19|2|90|6.8|6/8',
    'Tecno Camon 19 Neo|2|90|6.8|6',
    'Tecno Camon 20|2|90|6.67|8',
    'Tecno Camon 20 Pro 5G|4|120|6.67|8',
    'Tecno Camon 30|3|120|6.78|8/12',
    'Tecno Camon 30 Premier|4|120|6.77|12',
    '# Tecno Pova',
    'Tecno Pova|2|60|6.8|4/6',
    'Tecno Pova 2|2|60|6.9|4/6',
    'Tecno Pova 3|2|90|6.9|4/6',
    'Tecno Pova 4|3|90|6.82|6/8',
    'Tecno Pova 4 Pro|3|120|6.82|8',
    'Tecno Pova 5|3|120|6.78|8',
    'Tecno Pova 5 Pro|3|120|6.78|8',
    'Tecno Pova 6 Neo|2|120|6.78|8',
    'Tecno Pova 6 Pro|3|120|6.78|8/12',
    '# Tecno Phantom',
    'Tecno Phantom X|3|90|6.7|8',
    'Tecno Phantom X2|5|120|6.8|8/12',
    'Tecno Phantom X2 Pro|5|120|6.8|12'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Lenovo', text: [
    '# Lenovo',
    'Lenovo K9|1|60|5.7|3',
    'Lenovo K10 Plus|1|60|6.2|4',
    'Lenovo K12 Note|2|60|6.5|4',
    'Lenovo Z5s|3|60|6.3|6',
    'Lenovo Z6 Pro|4|60|6.4|6/8',
    '# Lenovo Legion',
    'Lenovo Legion Phone Duel|5|144|6.65|12/16',
    'Lenovo Legion Phone Duel 2|5|144|6.9|12/16',
    'Lenovo Legion Y70|5|144|6.67|8/12/16',
    'Lenovo Legion Y90|5|144|6.9|12/16'
  ].join('\n') });

  J.dbRaw.push({ brand: 'ZTE', text: [
    '# ZTE Blade',
    'ZTE Blade A51|1|60|6.5|2/3',
    'ZTE Blade A52|1|60|6.5|2/3',
    'ZTE Blade A53|1|60|6.5|2',
    'ZTE Blade A72|1|60|6.74|3',
    'ZTE Blade V10|2|60|6.3|4',
    'ZTE Blade V30 Vita|2|60|6.8|4',
    'ZTE Blade V40|2|60|6.7|4/6',
    'ZTE Blade V40 Design|2|60|6.7|6',
    'ZTE Blade V50|3|90|6.6|8',
    '# ZTE Axon',
    'ZTE Axon 10 Pro|4|60|6.47|6/8',
    'ZTE Axon 20 5G|3|60|6.92|6/8',
    'ZTE Axon 30|4|120|6.92|8/12',
    'ZTE Axon 40 Ultra|5|120|6.8|8/12/16',
    'ZTE Axon 50 Ultra|5|120|6.8|12/16'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Nubia', text: [
    '# Red Magic',
    'Red Magic 3|4|90|6.65|8/12',
    'Red Magic 3S|4|90|6.65|8/12',
    'Red Magic 5G|5|144|6.65|8/12/16',
    'Red Magic 5S|5|144|6.65|8/12/16',
    'Red Magic 6|5|165|6.8|8/12/16',
    'Red Magic 6 Pro|5|165|6.8|12/16',
    'Red Magic 6R|4|144|6.67|8/12',
    'Red Magic 7|5|165|6.8|8/12/16',
    'Red Magic 7 Pro|5|165|6.8|12/16',
    'Red Magic 7S Pro|5|165|6.8|12/16',
    'Red Magic 8 Pro|5|120|6.8|12/16',
    'Red Magic 8S Pro|5|120|6.8|12/16',
    'Red Magic 9 Pro|5|120|6.8|12/16',
    'Red Magic 9S Pro|5|120|6.8|12/16',
    'Red Magic 10 Pro|5|144|6.85|12/16',
    'Red Magic 10 Air|5|120|6.8|12/16',
    '# Nubia',
    'Nubia Neo|2|90|6.6|8',
    'Nubia Neo 2|3|120|6.7|8',
    'Nubia Z50|5|120|6.7|8/12/16',
    'Nubia Z60 Ultra|5|120|6.8|12/16'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Sony', text: [
    '# Xperia 1',
    'Xperia 1|4|60|6.5|6',
    'Xperia 1 II|5|60|6.5|8',
    'Xperia 1 III|5|120|6.5|12',
    'Xperia 1 IV|5|120|6.5|12',
    'Xperia 1 V|5|120|6.5|12',
    'Xperia 1 VI|5|120|6.5|12',
    'Xperia 1 VII|5|120|6.5|12',
    '# Xperia 5',
    'Xperia 5|4|60|6.1|6',
    'Xperia 5 II|5|120|6.1|8',
    'Xperia 5 III|5|120|6.1|8',
    'Xperia 5 IV|5|120|6.1|8',
    'Xperia 5 V|5|120|6.1|8',
    '# Xperia 10 e outros',
    'Xperia 10|2|60|6.0|3/4',
    'Xperia 10 II|2|60|6.0|4',
    'Xperia 10 III|3|60|6.0|6',
    'Xperia 10 IV|3|60|6.0|6',
    'Xperia 10 V|3|60|6.1|6/8',
    'Xperia 10 VI|3|60|6.1|8',
    'Xperia Pro-I|5|60|6.5|12',
    'Xperia XZ|3|60|5.2|3',
    'Xperia XZ1|3|60|5.2|4',
    'Xperia XZ2|3|60|5.7|4',
    'Xperia XZ3|3|60|6.0|4',
    'Xperia L3|1|60|5.7|3',
    'Xperia L4|1|60|6.2|3',
    'Xperia XA1|1|60|5.0|3',
    'Xperia XA2|1|60|5.2|3/4'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Google Pixel', text: [
    '# Pixel',
    'Pixel 2|3|60|5.0|4',
    'Pixel 2 XL|3|60|6.0|4',
    'Pixel 3|3|60|5.5|4',
    'Pixel 3 XL|3|60|6.3|4',
    'Pixel 3a|2|60|5.6|4',
    'Pixel 3a XL|2|60|6.0|4',
    'Pixel 4|4|90|5.7|6',
    'Pixel 4 XL|4|90|6.3|6',
    'Pixel 4a|3|60|5.8|6',
    'Pixel 4a 5G|3|60|6.2|6',
    'Pixel 5|3|90|6.0|8',
    'Pixel 5a|3|60|6.3|6',
    'Pixel 6|5|90|6.4|8',
    'Pixel 6 Pro|5|120|6.7|12',
    'Pixel 6a|4|60|6.1|6',
    'Pixel 7|5|90|6.3|8',
    'Pixel 7 Pro|5|120|6.7|12',
    'Pixel 7a|4|90|6.1|8',
    'Pixel Fold|5|120|7.6|12',
    'Pixel 8|5|120|6.2|8',
    'Pixel 8 Pro|5|120|6.7|12',
    'Pixel 8a|5|120|6.1|8',
    'Pixel 9|5|120|6.3|12',
    'Pixel 9 Pro|5|120|6.3|16',
    'Pixel 9 Pro XL|5|120|6.8|16',
    'Pixel 9 Pro Fold|5|120|8.0|16',
    'Pixel 9a|5|120|6.3|8',
    'Pixel 10|5|120|6.3|12',
    'Pixel 10 Pro|5|120|6.3|16',
    'Pixel 10 Pro XL|5|120|6.8|16',
    'Pixel 10 Pro Fold|5|120|8.0|16',
    'Pixel 10a|4|120|6.3|8'
  ].join('\n') });

  J.dbRaw.push({ brand: 'LG', text: [
    '# LG K e Q',
    'LG K10|1|60|5.3|2',
    'LG K11|1|60|5.3|2',
    'LG K12+|1|60|5.7|3',
    'LG K20|1|60|5.5|2',
    'LG K22|1|60|6.2|2',
    'LG K40|1|60|5.7|2',
    'LG K41S|1|60|6.5|3',
    'LG K42|1|60|6.6|3/4',
    'LG K50|1|60|6.3|3',
    'LG K50S|2|60|6.5|3',
    'LG K51S|2|60|6.5|3',
    'LG K52|2|60|6.6|4',
    'LG K61|2|60|6.5|4',
    'LG K62|2|60|6.6|4',
    'LG K71|2|60|6.8|3',
    'LG Q6|1|60|5.5|2',
    'LG Q60|1|60|6.3|3',
    'LG Q70|2|60|6.4|4',
    '# LG G, V e especiais',
    'LG G6|2|60|5.7|4',
    'LG G7 ThinQ|3|60|6.1|4/6',
    'LG G8 ThinQ|4|60|6.1|6',
    'LG G8S ThinQ|3|60|6.2|6',
    'LG V30|3|60|6.0|4/6',
    'LG V40 ThinQ|3|60|6.4|6',
    'LG V50 ThinQ|4|60|6.4|6',
    'LG V60 ThinQ|4|60|6.8|8',
    'LG Velvet|4|60|6.8|6/8',
    'LG Wing|4|60|6.8|8',
    'LG Stylo 6|2|60|6.8|3'
  ].join('\n') });

  J.dbRaw.push({ brand: 'Nokia', text: [
    '# Nokia (séries antigas)',
    'Nokia 1|1|60|4.5|1',
    'Nokia 2|1|60|5.0|1',
    'Nokia 2.2|1|60|5.7|2',
    'Nokia 2.3|1|60|6.2|2',
    'Nokia 2.4|1|60|6.5|2/3',
    'Nokia 3.1|1|60|5.2|2',
    'Nokia 3.4|1|60|6.4|3/4',
    'Nokia 5.3|1|60|6.5|3/4/6',
    'Nokia 5.4|2|60|6.4|4/6',
    'Nokia 6.2|2|60|6.3|3/4/6',
    'Nokia 7.2|2|60|6.3|4/6',
    'Nokia 8.3 5G|3|90|6.8|6/8',
    'Nokia 9 PureView|3|60|6.0|6',
    '# Nokia C, G e X',
    'Nokia C01 Plus|1|60|5.45|1/2',
    'Nokia C2|1|60|5.7|1/2',
    'Nokia C10|1|60|6.5|1/2',
    'Nokia C20|1|60|6.5|1/2',
    'Nokia C21|1|60|6.5|2/3',
    'Nokia C22|1|60|6.5|2/3',
    'Nokia C30|1|60|6.82|2/3',
    'Nokia C31|1|60|6.7|3/4',
    'Nokia G10|1|60|6.5|3/4',
    'Nokia G11|1|60|6.5|3/4',
    'Nokia G20|1|60|6.5|4',
    'Nokia G21|1|90|6.5|4/6',
    'Nokia G22|1|60|6.5|4',
    'Nokia G42 5G|2|90|6.56|4/6/8',
    'Nokia G50|2|90|6.82|4/6',
    'Nokia G60 5G|3|120|6.58|4/6',
    'Nokia X10|2|60|6.67|4/6',
    'Nokia X20|2|60|6.67|6/8',
    'Nokia X30|3|90|6.43|6/8',
    'Nokia XR20|3|60|6.67|4/6'
  ].join('\n') });

  /* ---- Outras marcas (cada marca tem seu nome, mas aparecem juntas no botão "Outras") ---- */
  J.dbRaw.push({ brand: 'Nothing', group: 'Outras', text: [
    '# Nothing e CMF',
    'Nothing Phone (1)|3|120|6.55|8/12',
    'Nothing Phone (2)|5|120|6.7|8/12/16',
    'Nothing Phone (2a)|3|120|6.7|8/12',
    'Nothing Phone (2a) Plus|4|120|6.7|12',
    'Nothing Phone (3a)|3|120|6.77|8/12',
    'Nothing Phone (3a) Pro|3|120|6.77|8/12',
    'Nothing Phone (3)|5|120|6.67|12/16',
    'CMF Phone 1|3|120|6.67|6/8',
    'CMF Phone 2 Pro|3|120|6.77|8/12'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Black Shark', group: 'Outras', text: [
    '# Black Shark',
    'Black Shark 2|5|60|6.4|6/8/12',
    'Black Shark 3|5|90|6.7|8/12',
    'Black Shark 4|5|144|6.7|8/12',
    'Black Shark 4 Pro|5|144|6.7|8/12/16',
    'Black Shark 5|5|144|6.7|8/12',
    'Black Shark 5 Pro|5|144|6.7|8/12/16'
  ].join('\n') });
  J.dbRaw.push({ brand: 'TCL', group: 'Outras', text: [
    '# TCL',
    'TCL 10 SE|1|60|6.5|4',
    'TCL 20 SE|1|60|6.8|4',
    'TCL 30 SE|1|60|6.5|4',
    'TCL 40 SE|1|90|6.8|4/6',
    'TCL 40 NxtPaper|2|90|6.8|8',
    'TCL 50 SE|2|120|6.8|6/8'
  ].join('\n') });
  J.dbRaw.push({ brand: 'itel', group: 'Outras', text: [
    '# itel',
    'itel A60s|1|60|6.6|4',
    'itel A70|1|90|6.6|4/6',
    'itel P40|1|60|6.8|4',
    'itel P55|1|90|6.6|6/8',
    'itel S23|1|90|6.6|8'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Positivo', group: 'Outras', text: [
    '# Positivo',
    'Positivo Twist 4|1|60|6.1|1/2',
    'Positivo Twist 5|1|60|6.1|2'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Alcatel', group: 'Outras', text: [
    '# Alcatel',
    'Alcatel 1B (2020)|1|60|5.5|2',
    'Alcatel 3L (2020)|1|60|6.2|3',
    'Alcatel 1S (2021)|1|60|6.5|3'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Meizu', group: 'Outras', text: [
    '# Meizu',
    'Meizu 18|5|120|6.2|8/12',
    'Meizu 18 Pro|5|120|6.7|8/12',
    'Meizu 20|5|120|6.6|8/12/16',
    'Meizu 20 Pro|5|120|6.8|12/16',
    'Meizu 21|5|120|6.6|12/16',
    'Meizu 21 Pro|5|120|6.8|12/16'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Blackview', group: 'Outras', text: [
    '# Blackview',
    'Blackview A53|1|60|6.5|3',
    'Blackview A70|1|60|6.5|3',
    'Blackview A80|1|60|6.2|2/4',
    'Blackview BV6600|1|60|5.7|4',
    'Blackview BV9300|2|60|6.7|12'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Ulefone', group: 'Outras', text: [
    '# Ulefone',
    'Ulefone Note 14|1|60|6.5|4',
    'Ulefone Armor 18|3|60|6.58|12',
    'Ulefone Armor 21|3|60|6.58|12'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Doogee', group: 'Outras', text: [
    '# Doogee',
    'Doogee S98 Pro|2|60|6.3|8',
    'Doogee S100 Pro|2|60|6.58|12',
    'Doogee V30|3|120|6.58|8'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Cubot', group: 'Outras', text: [
    '# Cubot',
    'Cubot Note 21|1|90|6.56|6',
    'Cubot KingKong 9|2|60|6.5|12',
    'Cubot X70|2|60|6.58|12'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Sharp', group: 'Outras', text: [
    '# Sharp',
    'Sharp Aquos R8|5|240|6.39|12',
    'Sharp Aquos sense8|3|60|6.1|6'
  ].join('\n') });
  J.dbRaw.push({ brand: 'Fairphone', group: 'Outras', text: [
    '# Fairphone',
    'Fairphone 4|3|60|6.3|6/8',
    'Fairphone 5|3|90|6.46|8'
  ].join('\n') });
})();
