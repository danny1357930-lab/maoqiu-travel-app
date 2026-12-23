'use strict';
/* 可以直接在 App 裡選的店家。一行：景點|中文說法|日文名（查地圖用）|吃什麼|1＝查得到近期資訊|Tabelog 分數|評價數|Tabelog 網址
   有分數的取自 Tabelog 各區排行（中午 4,000 日圓以內，2026 年 12 月查），分數會變，要更新就重查同一頁。沒分數的是還沒查到的老店。
   使用者選的店存在行程的 places 裡：d 第幾天、m 哪一餐。 */
const SHOPS=`
asakusa|麵 Mitsui|麺 みつヰ|拉麵|1|3.82|1662|tokyo/A1311/A131102/13284327
asakusa|龜十|亀十|鬆軟的銅鑼燒，外帶|1|3.79|4618|tokyo/A1311/A131102/13003655
asakusa|千葉屋|千葉屋 浅草|炸地瓜（大學芋），外帶|1|3.79|1642|tokyo/A1311/A131102/13008691
asakusa|水果 Parlor 後藤|フルーツパーラーゴトー|水果聖代|1|3.77|1734|tokyo/A1311/A131102/13095672
asakusa|淺草浪花家|浅草浪花家|鯛魚燒和刨冰|1|3.75|1751|tokyo/A1311/A131102/13120735
asakusa|洋食 Yoshikami|ヨシカミ 浅草店|老派洋食和牛排|1|3.71|3608|tokyo/A1311/A131102/13003654
skytree|吾妻橋 藪蕎麥|吾妻橋 やぶそば|蕎麥麵|1|3.70|899|tokyo/A1311/A131102/13007981
ameyoko|兔屋|うさぎや 上野|銅鑼燒，外帶|1|3.84|4104|tokyo/A1311/A131101/13003599
ameyoko|Delhi 上野店|デリー 上野店|印度咖哩，偏辣|1|3.78|3828|tokyo/A1311/A131101/13003605
ameyoko|拉麵 鴨 to 蔥|らーめん 鴨to葱|鴨湯拉麵|1|3.73|4964|tokyo/A1311/A131101/13210392
ameyoko|甘味處 Mitsubachi|甘味処 みつばち 本店|紅豆甜點、刨冰|1|3.73|1362|tokyo/A1311/A131101/13003590
ginza|銀座 八五|銀座 八五|拉麵|1|3.95|2613|tokyo/A1301/A130101/13228602
ginza|麥與橄欖|むぎとオリーブ 銀座本店|拉麵和沾麵|1|3.76|4756|tokyo/A1301/A130101/13164932
ginza|喫茶 YOU|YOU 東銀座|蛋包飯和三明治|1|3.72|3855|tokyo/A1301/A130101/13002318
ginza|炸豬排 檍|とんかつ檍 銀座8丁目店|炸豬排|1|3.70|1883|tokyo/A1301/A130101/13219635
tsukiji|西邑|にし邑 銀座|炸豬排|1|3.69|2042|tokyo/A1301/A130101/13025298
tsukiji|American 喫茶|アメリカン 東銀座|三明治，外帶|1|3.68|2209|tokyo/A1301/A130101/13051375
redbrick|丸祇羅|丸祇羅 関内|咖哩|1|3.80|1236|kanagawa/A1401/A140104/14079157
redbrick|丿貫 福富町本店|丿貫 福富町本店|拉麵|1|3.78|2319|kanagawa/A1401/A140104/14062435
redbrick|中華蕎麥 時雨|中華蕎麦 時雨 伊勢佐木長者町本店|拉麵|1|3.77|1876|kanagawa/A1401/A140104/14067138
anpanyoko|Dorer 麵包蛋糕|ペストリーショップ ドーレ 横浜ベイシェラトン|飯店的麵包和蛋糕，外帶|1|3.77|1392|kanagawa/A1401/A140101/14000421
kuromon|玉製家|玉製家|萩餅，外帶|1|3.76|1322|osaka/A2701/A270202/27001576
dotonbori|麵屋丈六 難波店|麺屋 丈六 なんば店|拉麵，星期三休息|1|3.73|2803|osaka/A2701/A270202/27084754
dotonbori|Alcyon 可麗餅|クレープリー・アルション|可麗餅和法式薄餅|1|3.72|2385|osaka/A2701/A270202/27003897
dotonbori|千歲 本店|千とせ 本店|烏龍麵和蕎麥麵，星期二、五休息|1|3.72|2355|osaka/A2701/A270202/27002763
dotonbori|浪花 麵次郎|なにわ 麺次郎|拉麵和沾麵，近鐵難波站內|1|3.71|2290|osaka/A2701/A270202/27112089
dotonbori|木田武烏龍麵|き田たけうどん|烏龍麵，星期一、四休息|1|3.71|1181|osaka/A2701/A270202/27103359
kuromon|福太郎 本店|福太郎 本店|大阪燒和鐵板燒|1|3.70|2882|osaka/A2701/A270202/27002665
kiyomizu|山元麵藏|山元麺蔵|烏龍麵，在平安神宮附近|1|3.95|2887|kyoto/A2601/A260301/26002504
gion|鍵善良房 四條本店|鍵善良房 四条本店|葛切等和菓子|1|3.78|2007|kyoto/A2601/A260301/26001887
gion|祇園 德屋|ぎおん徳屋|蕨餅和刨冰|1|3.76|2325|kyoto/A2601/A260301/26002075
nijo|森林食堂|森林食堂 二条|咖哩|1|3.87|639|kyoto/A2601/A260203/26020410
nishiki|大極殿本舖 六角店|大極殿本舗 六角店|和菓子和甜點內用|1|3.77|1219|kyoto/A2601/A260202/26004652
nijo|空蟬亭|空蝉亭 二条城|炸豬排和洋食|1|3.76|530|kyoto/A2601/A260203/26030601
kinkaku|Kew|Kew 龍安寺|甜甜圈咖啡店|1|3.81|268|kyoto/A2601/A260402/26032124
krm|寶泉 京都站店|宝泉 JR新幹線京都駅店|和菓子和抹茶，車站內|1|3.77|1099|kyoto/A2601/A260101/26006790
narapark|玄|玄 奈良|蕎麥麵|1|4.01|598|nara/A2901/A290101/29000052
narapark|中谷堂|中谷堂 奈良|現搗艾草麻糬|1|3.72|2802|nara/A2901/A290101/29000222
narapark|Pokupoku|ぽくぽく 奈良|炸豬排|1|3.69|343|nara/A2901/A290101/29006452
narapark|寶石箱|ほうせき箱 奈良|刨冰|1|3.68|1111|nara/A2901/A290101/29011038
narapark|櫻花漢堡|さくらバーガー 奈良|漢堡和三明治|1|3.67|826|nara/A2901/A290101/29006078
narapark|若草咖哩本舖|若草カレー本舗|咖哩|1|3.66|810|nara/A2901/A290101/29006593
kobeport|Comme Chinois|コム・シノワ 三宮|麵包和咖啡|1|3.75|2264|hyogo/A2801/A280101/28004087
kobeport|樂關記|楽関記|小籠包和中華料理|1|3.74|1418|hyogo/A2801/A280102/28049146
kobeport|Freundlieb 咖啡|カフェ フロインドリーブ 本店|老教堂裡的三明治和蛋糕|1|3.73|1977|hyogo/A2801/A280101/28000366
kobeport|洋食的朝日|洋食の朝日|炸牛排等老派洋食|1|3.72|2025|hyogo/A2801/A280102/28000591
kobeport|Grill 一平 三宮店|グリル一平 三宮店|蛋包飯和洋食|1|3.70|2041|hyogo/A2801/A280101/28031154
kobeport|神戶牛丼 廣重|神戸牛丼 広重|牛丼|1|3.69|861|hyogo/A2801/A280101/28033392
tanuki|欅 薄野本店|けやき すすきの本店|味噌拉麵|1|3.70|3386|hokkaido/A0101/A010103/1000150
tanuki|炸豬排恭平|とんかつ恭平 札幌|炸豬排|1|3.70|173|hokkaido/A0101/A010103/1078535
tanuki|Suage+ 湯咖哩|スープカリー スアゲ プラス|湯咖哩|1|3.68|2439|hokkaido/A0101/A010103/1006004
tanuki|Itadakimasu|いただきます。 すすきの|成吉思汗烤羊肉|1|3.68|1710|hokkaido/A0101/A010103/1036161
odori|拉麵信玄 南 6 條店|らーめん 信玄 南６条店|味噌拉麵|1|3.67|3524|hokkaido/A0101/A010103/1002793
tanuki|牛奶村|ミルク村 SAPPORO本店|冰淇淋|1|3.66|1098|hokkaido/A0101/A010103/1000194
sakaimachi|白熊食堂|シロクマ食堂 小樽|日式定食|1|3.66|496|hokkaido/A0106/A010601/1037103
otaruaq|民宿 青塚食堂|民宿 青塚食堂|烤魚和海鮮，在水族館附近|1|3.65|987|hokkaido/A0106/A010601/1001467
otarucanal|籔半|小樽・蕎麦屋・籔半|蕎麥麵|1|3.63|450|hokkaido/A0106/A010601/1000420
otarucanal|拉麵 Mikan|らーめん みかん 小樽|拉麵|1|3.63|797|hokkaido/A0106/A010601/1000904
sakaimachi|北一 Hall|北一ホール 小樽|點煤油燈的咖啡廳|1|3.59|1008|hokkaido/A0106/A010601/1000052
otarucanal|政壽司 本店|おたる政寿司 本店|握壽司（生食）|1|3.58|1103|hokkaido/A0106/A010601/1000209
sakaimachi|LeTAO 本店|小樽洋菓子舗ルタオ本店|雙層乳酪蛋糕|1|3.55|2774|hokkaido/A0106/A010601/1000304
kushida|博多元氣一杯|博多元気一杯!!|豚骨拉麵|1|3.74|2910|fukuoka/A4001/A400106/40000488
canal|葉隱烏龍麵|葉隠うどん|博多烏龍麵|1|3.73|2167|fukuoka/A4001/A400101/40004342
kushida|德永屋 總本店|博多もつ鍋 徳永屋 総本店|牛雜鍋|1|3.73|1239|fukuoka/A4001/A400101/40056861
canal|博多一雙 本店|博多一双 博多駅東本店|豚骨拉麵|1|3.72|5956|fukuoka/A4001/A400101/40032701
yatai|吉塚鰻魚屋|博多名代 吉塚うなぎ屋|鰻魚飯|1|3.72|2914|fukuoka/A4001/A400102/40000017
yanagi|GARAM|GARAM 福岡|印度咖哩|1|3.90|509|fukuoka/A4001/A400103/40032412
yanagi|魚忠|田中田式海鮮食堂 魚忠|海鮮定食|1|3.76|761|fukuoka/A4001/A400103/40040601
ohori|法國菓子 16 區|フランス菓子16区|蛋糕|1|3.76|1288|fukuoka/A4001/A400104/40000550
yanagi|Da Gaetano 藥院店|ピッツェリア・ダ・ガエターノ 薬院店|窯烤披薩|1|3.74|813|fukuoka/A4001/A400104/40028105
kumamoto|洋食 橋本|洋食の店 橋本|洋食和咖哩|1|3.97|484|kumamoto/A4301/A430101/43000997
kumamoto|黑亭 本店|熊本ラーメン 黒亭 本店|黑蒜油豚骨拉麵|1|3.68|2708|kumamoto/A4301/A430101/43000091
kumamoto|勝烈亭 新市街本店|勝烈亭 新市街本店|炸豬排|1|3.68|1814|kumamoto/A4301/A430101/43000307
kumamoto|雪花山房|雪花山房 熊本|蕎麥麵和豆腐料理|1|3.73|305|kumamoto/A4301/A430101/43001170
kokusai|松本|まつもと 那覇|阿古豬涮涮鍋|1|3.71|1370|okinawa/A4701/A470101/47027108
kokusai|EIBUN 沖繩麵|OKINAWA SOBA EIBUN|沖繩麵|1|3.68|1449|okinawa/A4701/A470101/47017975
kokusai|燕鄉房|中国家常菜 燕郷房|中華料理|1|3.68|771|okinawa/A4701/A470101/47001716
kokusai|Zooton's|ズートンズ 久茂地店|漢堡|1|3.66|1057|okinawa/A4701/A470101/47002146
shuri|Suma Numee|すーまぬめぇ|沖繩麵|1|3.67|1953|okinawa/A4701/A470103/47001964
senaga|虎屋|とらや 沖縄そば 那覇|沖繩麵|1|3.66|1222|okinawa/A4701/A470103/47002599
zoopark|BURRATA|BURRATA 沖縄市|披薩|1|3.78|278|okinawa/A4703/A470301/47019115
zoopark|Ralph's 漢堡|ラルフズ バーガーレストラン|漢堡|1|3.73|380|okinawa/A4703/A470301/47021518
manza|da ENZO|pizzeria da ENZO 恩納村|披薩和海鮮|1|3.73|729|okinawa/A4703/A470303/47015653
churaumi|Captain Kangaroo|キャプテンカンガルー|漢堡|1|3.71|1298|okinawa/A4702/A470202/47027004
churaumi|岸本食堂|きしもと食堂 本部|1905 年開的沖繩麵店，星期三休息|1|3.67|1446|okinawa/A4702/A470202/47000068
pineapple|三矢|琉球銘菓 三矢 名護|沖繩甜甜圈，外帶|1|3.66|832|okinawa/A4702/A470201/47000741
jozenji|Il Pizzaiolo|イル・ピッツァイオーロ 仙台|窯烤披薩|1|4.04|541|miyagi/A0401/A040101/4016875
jozenji|嘉一 國分町店|仙台中華そば 銘店嘉一 国分町店|拉麵|1|3.76|1791|miyagi/A0401/A040101/4009075
jozenji|閣 本店|牛たん料理 閣 ブランドーム本店|炭烤牛舌|1|3.74|2888|miyagi/A0401/A040101/4000039
zuihoden|村上屋餅店|村上屋餅店 仙台|毛豆泥麻糬（ずんだ餅）|1|3.71|1815|miyagi/A0401/A040101/4000119
jozenji|彥一|甘味処 彦いち|日式甜點|1|3.70|996|miyagi/A0401/A040101/4001665
asaichi|仙令鮨 車站店|仙令鮨 JR仙台駅 3階店|站著吃的壽司（生食）|1|3.68|2071|miyagi/A0401/A040101/4000282
asaichi|鯛吉 名掛丁店|鯛きち 名掛丁店|鯛魚燒，外帶|1|3.66|872|miyagi/A0401/A040101/4002369
asaichi|司 東口店|牛タン焼専門店 司 東口ダイワロイネットホテル店|炭烤牛舌，車站東口|1|3.65|1442|miyagi/A0401/A040101/4010661
moriokajo|盛樓閣|盛楼閣|盛岡冷麵和烤肉|1|3.70|4139|iwate/A0301/A030101/3000020
moriokajo|大同苑 總本店|大同苑 盛岡総本店|烤肉和冷麵|1|3.69|566|iwate/A0301/A030101/3004421
zaimoku|福田麵包 本店|福田パン 長田町本店|現夾的大麵包，外帶|1|3.67|1656|iwate/A0301/A030101/3001022
moriokajo|食道園|食道園 盛岡|冷麵和烤肉|1|3.66|1194|iwate/A0301/A030101/3000025
moriokajo|Yamaya|やまや 盛岡 そば|蕎麥麵|1|3.64|527|iwate/A0301/A030101/3000253
zaimoku|可否館|光原社 可否館|光原社裡的咖啡館|1|3.62|418|iwate/A0301/A030101/3000261
hirosakijo|上原壽司|鮨 うえはら 弘前|壽司（生食）|1|3.72|218|aomori/A0202/A020201/2007680
hirosakijo|高橋中華蕎麥|たかはし中華そば店 弘前|小魚乾湯頭拉麵|1|3.68|984|aomori/A0202/A020201/2000196
hirosakijo|餐廳山崎|レストラン山崎 弘前|法國菜|1|3.67|375|aomori/A0202/A020201/2000326
renga|Grand Merci|グランメルシー 弘前|蛋糕和麵包|1|3.65|458|aomori/A0202/A020201/2000708
warasse|中華蕎麥 平子屋|中華そば ひらこ屋|小魚乾湯頭拉麵|1|3.70|989|aomori/A0201/A020101/2000625
warasse|Strauss|シュトラウス 青森|維也納式蛋糕|1|3.68|870|aomori/A0201/A020101/2000092
warasse|Always 中華蕎麥|青森中華そば オールウェイズ|拉麵|1|3.66|285|aomori/A0201/A020101/2010973
warasse|Gelato Naturale Due|ジェラート ナチュレ ドゥーエ|義式冰淇淋|1|3.66|658|aomori/A0201/A020101/2008523
harajuku|邁泉 青山本店|とんかつまい泉 青山本店|炸豬排，澡堂改建的店面
harajuku|Marion Crepes|マリオンクレープ 原宿竹下通り店|竹下通的可麗餅
gyoen|天婦羅船橋屋|天ぷら船橋屋 本店 新宿|現炸天婦羅
gyoen|追分糰子|追分だんご本舗 新宿本店|糰子和紅豆湯，休息用
tokyotower|野田岩 麻布飯倉本店|野田岩 麻布飯倉本店|鰻魚飯，離東京鐵塔很近
toyosu|千客萬來|豊洲 千客万来|很多攤海鮮和小吃，家人可以各吃各的
teppaku|伯爵邸|伯爵邸 大宮|大宮拿坡里義大利麵
enoshima|Tobiccho|しらす問屋とびっちょ 江の島本店|魩仔魚丼
hachiman|豐島屋 本店|豊島屋 本店 鎌倉|鴿子餅乾，買伴手禮
openair|田村銀勝亭|田むら銀かつ亭|豆腐豬排煮
oishi|餺飥不動|ほうとう不動 河口湖|南瓜味噌煮寬麵
tenjo|小作|甲州ほうとう小作 河口湖店|餺飥麵，座位多
tsutenkaku|達摩炸串|串かつだるま 新世界総本店|炸串，醬汁只能沾一次
skybldg|木地 大阪燒|お好み焼き きじ 梅田スカイビル店|大阪燒，藍天大廈地下
kidsplaza|花章魚|はなだこ 新梅田食道街|蔥花滿滿的章魚燒
kaiyukan|天保山美食街|なにわ食いしんぼ横丁|老大阪街景的美食街，就在海遊館旁
inari|Nezameya|祢ざめ家|豆皮壽司，稻荷大社參道上
krm|本家第一旭|本家 第一旭 たかばし本店|醬油拉麵，從早開到深夜|1
krm|新福菜館 本店|新福菜館 本店|黑醬油拉麵和黑炒飯|1
arashiyama|嵯峨豆腐 稻|嵯峨とうふ 稲 本店|豆皮和豆腐套餐，渡月橋旁
byodoin|中村藤吉 本店|中村藤吉本店 宇治|抹茶甜點和茶蕎麥麵
himeji|姬路車站蕎麥|えきそば 姫路駅|車站月台的中華麵配和風湯
jingu|六花亭 神宮茶屋|六花亭 神宮茶屋店|熱熱的判官餅
jigoku|溫泉市場|登別温泉 温泉市場|海鮮丼和烤海鮮
toya|若狹芋本舖|わかさいも本舗 洞爺湖本店|點心和輕食，看得到湖
asahiyama|蜂屋|らーめんの蜂屋 五条創業店|焦香豬油醬油拉麵
asahiyama|旭川拉麵村|あさひかわラーメン村|八家拉麵集中在一起，離動物園順路
aoiike|純平|洋食とCafe じゅんぺい 美瑛|炸蝦丼
tomita|唯我獨尊|唯我独尊 富良野|香腸咖哩
chitose|北海道拉麵道場|北海道ラーメン道場 新千歳空港|各地拉麵名店集中在航廈
dazaifu|Kasanoya|かさの家 太宰府|現烤梅枝餅
yanagawa|本吉屋|元祖本吉屋 柳川|蒸籠鰻魚飯
mojiko|伽哩本舖|伽哩本舗 門司港レトロ店|焗烤咖哩
beppu|東洋軒|レストラン東洋軒 別府|雞肉天婦羅的創始店
beppu|地獄蒸工房 鐵輪|地獄蒸し工房 鉄輪|自己用溫泉蒸氣蒸菜
senaga|Umikaji Terrace|瀬長島ウミカジテラス|看海的白色小店，選擇多
america|濱屋|浜屋そば 北谷|沖繩麵，宮城海岸旁
world|中本天婦羅|中本鮮魚てんぷら店 奥武島|現炸海鮮天婦羅，在小島上
pineapple|宮里蕎麥|宮里そば 名護|排骨沖繩麵，星期三休息|1
manza|中村蕎麥|なかむらそば 恩納村|海菜沖繩麵，看得到海
zanpa|御菓子御殿 讀谷本店|御菓子御殿 読谷本店|紅芋塔的本店，可以現場吃
matsushima|松島魚市場|松島さかな市場|烤牡蠣、海鮮丼，二樓有座位
motsuji|站前芭蕉館|駅前芭蕉館 平泉|盛在小碗裡的一口蕎麥麵
kakubuke|食堂 Inaho|食堂いなほ 角館|稻庭烏龍麵和煙燻蘿蔔料理`.trim().split('\n').map(l=>{const[s,n,jp,a,v,r,c,t]=l.split('|');return Object.assign({s,n,jp,a,v:v?1:0},r&&{r:+r,c:+c,t});});
/* 評論重點：g 好評、b 差評、from–to 是評論的月份。只能整理自真的讀過的 Tabelog 評論頁（網址後面加 COND-0/smp1/?srt=visit 可以照時間排），用自己的話寫，不可以猜。
   過了三個月畫面會自動標「超過三個月」。沒讀過的不要放，使用者可以按「更新評論」。 */
const TALK={
'tokyo/A1311/A131102/13003654':{g:'燉牛肉軟嫩、醬汁濃，對小孩友善',b:'有人覺得沒有想像中好吃，有空位還要等',from:'2026/12',to:'2026/12'},
'tokyo/A1301/A130101/13164932':{g:'蛤蜊湯頭濃，麵有嚼勁，上菜快',b:'下雨的平日也有 10 到 20 人排隊',from:'2026/11',to:'2026/12'},
'osaka/A2701/A270202/27002665':{g:'大阪燒和蔥燒鬆軟好吃，店員有活力',b:'常要等 30 分左右，觀光客很多',from:'2026/11',to:'2026/12'},
'kyoto/A2601/A260301/26002504':{g:'麵很Q，牛蒡天婦羅和高湯受好評',b:'很難訂位，有人打了上百通電話；有人覺得服務差',from:'2026/11',to:'2026/12'},
'hokkaido/A0101/A010103/1000150':{g:'味噌湯濃而不膩，玉米奶油拉麵受歡迎',b:'常要等 30 分；有人覺得湯不夠有層次',from:'2026/11',to:'2026/12'},
'fukuoka/A4001/A400101/40032701':{g:'豚骨湯濃，先買餐券所以上菜快',b:'尖峰要排 30 到 60 分；有人覺得豚骨味太重',from:'2026/12',to:'2026/12'},
'iwate/A0301/A030101/3000020':{g:'冷麵很Q，牛舌厚實，座位寬',b:'一開門就有人排隊，週末更多',from:'2026/12',to:'2026/12'},
'okinawa/A4701/A470101/47017975':{g:'湯頭鮮，一次吃到三種排骨很滿足',b:'週日中午有人等 40 分',from:'2026/11',to:'2026/12'},
'miyagi/A0401/A040101/4000039':{g:'牛舌很軟，牛尾湯也受好評',b:'有人等一到三小時；有人覺得店員很趕',from:'2026/11',to:'2026/12'}
};
const Shops=(()=>{
/* 已選的店在內建清單裡的分數，沒有就是空字串 */
const star=x=>{const y=x.r?x:SHOPS.find(k=>url(k)===x.u);return y&&y.r?`★${y.r.toFixed(2)}`:'';},page=x=>x.t?`https://tabelog.com/${x.t}/dtlrvwlst/`:'',talk=x=>TALK[x.t]||null;
const N=typeof SPOTS==='undefined',S=N?require('./data.js').SPOTS:SPOTS,P=N?require('./planner.js'):Planner,PL=N?require('./places.js').Places:Places,area=id=>S[id]?S[id].region+S[id].area:'';
const near=id=>SHOPS.filter(x=>area(x.s)===area(id)).sort((a,b)=>(b.r||0)-(a.r||0)),of=ids=>{const A=new Set(ids.map(area));return SHOPS.filter(x=>A.has(area(x.s))).sort((a,b)=>(b.r||0)-(a.r||0));};
const url=x=>x.u||PL.find(x.jp||x.n),foods=t=>(t.places||[]).filter(x=>x.k==='food'),has=(t,x)=>foods(t).some(y=>y.u===url(x));
const rec=(x,o)=>Object.assign({n:x.n,k:'food',a:x.a||'',u:url(x)},x.s&&{s:x.s},o);
/* 指定第幾天的哪一餐，同一餐只留一間 */
const pick=(t,x,d,m)=>Object.assign({},t,{places:PL.clean([...(t.places||[]).filter(y=>y.u!==url(x)&&!(y.k==='food'&&y.d===d&&y.m===m)),rec(x,{d,m})])});
const toggle=(t,x)=>has(t,x)?PL.drop(t,url(x)):PL.merge(t,[rec(x)]),move=(t,u,d)=>Object.assign({},t,{places:PL.clean((t.places||[]).map(x=>{if(x.u!==u)return x;const y=Object.assign({},x,{d});delete y.m;return y;}))});
/* 這間店算在哪一天：有指定就照指定，否則找會經過的那天 */
function dayOf(t,x){if(Number.isInteger(x.d))return t.days[x.d]?x.d:-1;if(!S[x.s])return-1;const i=t.days.findIndex(d=>d.ids.includes(x.s));return i>=0?i:t.days.findIndex(d=>d.ids.some(k=>area(k)===area(x.s)));}
/* 時間表上每一餐旁邊是哪個景點 */
function slots(items){const L=[];items.forEach((k,j)=>{if(k.k==='stop'&&k.eat)L.push([k.eat,k.id]);else if(k.n==='午餐'||k.n==='晚餐'){const o=items.slice(0,j).reverse().concat(items.slice(j)).find(x=>x.k==='stop');L.push([k.n,o?o.id:'']);}});return L;}
/* 一天要吃的店：{午餐, 晚餐, rest 其他想吃的} */
function day(t,i,sim){
  const d=t.days[i],L=foods(t).filter(x=>dayOf(t,x)===i),R={rest:[]};if(!L.length)return R;const Z=slots((sim||P.simulate(d.ids,d,P.norm(t.req))).items),take=(m,f)=>{if(R[m])return;const j=L.findIndex(f);if(j>=0)R[m]=L.splice(j,1)[0];};
  for(const m of['午餐','晚餐'])take(m,x=>x.m===m);for(const[m,id]of Z)take(m,x=>!x.m&&x.s&&area(x.s)===area(id));for(const[m]of Z)take(m,x=>!x.m&&!x.s);R.rest=L;return R;
}
/* 回飯店後的晚餐：離飯店最近、有店可選的景點 */
const byHotel=(t,i=0)=>{const h=(t.days[i]||{}).b||P.hotel(P.norm(t.req)),L=[...new Set(SHOPS.map(x=>x.s))].sort((a,b)=>P.kmOf(S[a],h)-P.kmOf(S[b],h));return P.kmOf(S[L[0]],h)<30?L[0]:'';};
const pins=t=>foods(t).filter(x=>S[x.s]&&dayOf(t,x)>=0).map(x=>({id:x.u,n:x.n,eat:1,day:dayOf(t,x),no:0,lat:S[x.s].lat-.0012,lon:S[x.s].lon+.0012}));
return{star,page,talk,near,of,has,url,pick,toggle,move,dayOf,slots,day,foods,byHotel,pins};
})();
if(typeof module!=='undefined')module.exports={SHOPS,TALK,Shops};
