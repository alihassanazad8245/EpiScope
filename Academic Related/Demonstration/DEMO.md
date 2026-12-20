# EpiScope ka practical demo

**Project 13 — Band abaadi mein infection ka phailao**

## Class mein pehle kya dikhana hai

Class se pehle [setup guide](../../README.md) se dependencies install kar lein. Desktop par project folder mein `Start EpiScope.cmd` par double-click karein. Agar server pehle se chal raha hai to [EpiScope](http://127.0.0.1:8502/) seedha khol lein. Terminal khula rehne dein. Chhoti screen par inputs dekhne ke liye **Edit parameters** dabayein.

### 1. Sawal se shuru karein (30 seconds)

**Simulator → Reset** dabayein. Instructor se kahein, “Agar 10,000 logon ki band community mein aaj 10 log infected hain, to sab se zyada log aik hi waqt mein kab infected honge? Hum ye bhi dekhenge ke calculation ka tareeqa badalne se jawab kitna badalta hai.”

**Total population** mein 10,000, **Initial infected** mein 10 aur **Initial recovered** mein 0 dikhayein. Baqi 9,990 susceptible hain. 10,000 misaal ke liye chuna hai. Is mein 100 log seedha 1% bante hain. Koi file kholne ki zaroorat nahin.

### 2. Pehli run aur graph (1 minute)

β ko 0.30, γ ko 0.10, duration ko 90 days, solver ko **RK4** aur step ko **0.5** par rehne dein. **Run simulation** dabayein. Aadha din aik step hai, is liye 180 steps aur shuru ki row mila kar 181 rows banti hain.

Slider ko day 0 par le ja kar play karein. Neeche waqt dinon mein hai. Baen taraf logon ki tadaad hai.

- **Neeli S** kam hoti hai kyun ke naye infected isi group se aate hain.
- **Laal I** us waqt infected log hain. Jab recover hone wale naye infections se zyada ho jaate hain to ye line neeche aati hai.
- **Hari R** mein recover hone wale jama hote rehte hain. Is model mein wapas infection nahin hota.

**Table → Peak row** dabayein. Day 38.5 par I taqreeban 3,007.68 hai. Card par round ho kar 3,008 dikhte hain. Total 10,000 hai. **People** par wapas aa kar slider ko day 90 par le jayein. Ab sirf taqreeban 93 active hain.

### 3. Sirf aik cheez badlein (40 seconds)

Sirf **Transmission rate (β)** ko 0.18 karein. **Run simulation** dobara dabayein. Pehle aur ab ke results dikhayein.

| Kya dekha | β = 0.30 | β = 0.18 |
| --- | ---: | ---: |
| Sab se bari sampled I | 3,007.68 | 1,184.51 |
| Us sample ka din | 38.5 | 80.5 |
| Day 90 par I | 92.52 | 1,082.02 |

“Transmission kam karne se peak chhoti aur der se aayi. Day 90 par doosri run mein zyada log abhi infected hain, kyun ke us ki peak ko sirf 9.5 din guzray hain.” Is misaal se samjha sakte hain ke peak aur aakhri din ka count do alag sawal hain.

### 4. Dono methods ka insaaf se muqabla (1 minute)

Pehle **Reset** karein. **Numerical analysis → Euler vs RK4** kholein. Day slider dono curves ko ek hi waqt par parhta hai.

1. **Largest gap** par day 29.5 dekhein. Euler 1,732.38 aur RK4 1,957.57 deta hai. Bara number minus chhota number karne par 225.19 milta hai. **Gap only** isi farq ko har din ke liye dikhata hai.
2. **Both curves** par wapas aayein. Euler ka high 3,066.52 day 39.5 par hai. RK4 ka high 3,007.68 day 38.5 par hai. In peaks ka farq taqreeban 59 hai. Dono peaks alag dinon par hain, is liye ye 225.19 se alag hai.
3. Neeche pehla step khol kar chaar slopes dikhayein. Euler shuru ki slope leta hai. RK4 chaar slopes ko mukhtalif weights de kar milaata hai.
4. **Step-size error** mein h ko 0.5 se 0.25 hota hua dikhayein. Euler ka RMSE 98.27 se 49.12 aur RK4 ka 0.001282 se taqreeban 0.0000832 ho gaya. Reference RK4 ki aur chhote step wali run hai. Is se numerical farq ka pata chalta hai. Asal shehar ke cases ki tasdeeq ke liye alag observations chahiye.

### 5. Peak ka waqt aur total naye cases (40 seconds)

**Peak & incidence** kholein. Day 38 aur 38.5 ke darmiyan S threshold cross karti hai. Bisection ka estimate day 38.358 hai. Is waqt recoveries aur naye infections ki rates barabar hoti hain. Graph ki laal line ki unchai aur us ki slope mein farq samjhayein.

“90 din mein taqreeban 9,375 naye infections aaye. Ye S ke shuru aur aakhir ke counts ka farq hai. Trapezoidal rule se bhi qareeban yahi jawab aata hai. Shuru ke 10 log is mein shamil nahin.”

### 6. CSV aur report (1 minute)

**Data & reports → Choose CSV** dabayein aur project ke `data` folder se [sample_sir_observations.csv](../../data/sample_sir_observations.csv) choose karein. Waqt kam ho to **Load sample** se wohi file khul jaati hai.

Ye alag synthetic run hai. Shuru mein 25 infected thay aur β = 0.32 tha. Day 0 se 60 tak 61 rows hain. Day 31 par highest recorded I = 3,247 hai. Graph ke neeche table aur **Processed CSV** dikhayein. Is download mein aik extra column daily net change ka hai.

Upar **Current simulation → Download PDF** dabayein. Pehla page inputs aur curves ka hai. Doosre par methods, RMSE aur population ka check hai. **PDF last simulation ka hai.** CSV load karne se simulator ke parameters nahin badle. Semester ki written report [Documents](../Documents/) mein alag rakhi hui hai.

**Aakhri jumla** — “Hum ne same model ko do tareeqon se khud solve kiya, chhota step le kar error dekha aur check kiya ke total population poori run mein barabar rehti hai.”

## Agar instructor apni values dein

1. N = 500, I = 5 aur R = 15 likhein. App baqi 480 susceptible khud nikaalegi. Rates ki units per day hain. Run dabane se pehle inputs confirm kar lein.
2. Agar N ki jagah 4 kar dein to I + R zyada ho jaayega. Run band ho jaati hai. Pehle wali graph ab bhi last valid run ki hai. **Reset** se misaal wapas aaye gi.
3. Har tajurbe se pehle reset karein. Sirf I(0) = 0 karne par infection shuru nahin hota. Sirf γ = 0.40 karne par shuru se hi kami aati hai. Sirf duration = 5 karne par **Pending** ka matlab hai ke peak is waqt tak nazar nahin aayi.

Agar projector ya server ka masla ho to [screenshots aur example PDF](../Presentation/Project%2013.md) khol lein. Demo khatam ho to terminal mein Ctrl+C dabayein.

## Ab andar ki calculation samjhein

| Naam | Matlab aur misaal |
| --- | --- |
| `population` ya N | Band community ke sab log. Koi andar ya bahar nahin jaata. |
| S, susceptible | Jinhein infection lag sakta hai. S(0) = N − I(0) − R(0). |
| `infected` ya I(0) | Shuru mein infected log. I(t) sirf waqt t par active log hain. |
| `recovered` ya R(0) | Shuru mein recover ho chuke log. R(t) mein har recovery se izafa hota hai. |
| `beta` ya β | Transmission coefficient. Naye infections ki rate βSI/N hai. β = 0.30 ka matlab ye nahin ke har din 30% abaadi infected ho jaati hai. |
| `gamma` ya γ | Recovery rate. Aik din ki instantaneous recovery rate γI log hai. γ = 0.10 par mean infectious period 1/γ = 10 din hai. Har shakhs lazmi 10 din baad recover nahin karta. |
| `step` ya h | Do numerical updates ke darmiyan waqt. 0.5 din ka matlab 12 ghantay hai. |
| `duration` | Kitne din tak model ko chalana hai. Ye h se alag hai. |
| R₀ aur R(0) | R₀ = β/γ poori tarah susceptible population ka basic reproduction number hai. R(0) recovered logon ki shuru ki tadaad hai. Default mein R₀ = 3 aur R(0) = 0. |
| Alpha | Is SIR implementation mein α ka parameter nahin hai. |

### Pehla half-day haath se nikaalein

1. Naye infections ki rate = 0.30 × 9,990 × 10 / 10,000 = **2.997 log per day**.
2. Recoveries ki rate = 0.10 × 10 = **1 shakhs per day**.
3. I ki net rate = 2.997 − 1 = **1.997 log per day**. S ki rate −2.997 aur R ki rate +1 hai. In teeno ko jama karein to zero hai.
4. Euler mein I₁ = 10 + 0.5 × 1.997 = **10.9985**. S₁ = 9,988.5015 aur R₁ = 0.5. Total phir bhi 10,000 hai.
5. RK4 mein I ki chaar slopes 1.997, 2.09646, 2.10142 aur 2.20630 aati hain. Inka weighted average 2.09984 hai. I₁ = 10 + 0.5 × 2.09984 ≈ **11.04992**.

RK4 ka seedha khayal ye hai ke aadhe din ke beech bhi log groups badal rahe hain. Har stage mein poori state y = (S, I, R) ke liye f(y) se teen rates nikalti hain.

```text
k1 = f(y)
k2 = f(y + h k1 / 2)
k3 = f(y + h k2 / 2)
k4 = f(y + h k3)
y_next = y + h (k1 + 2 k2 + 2 k3 + k4) / 6
```

Hamare code mein k rates hain, is liye h bahar lagta hai. Agar lab example mein h pehle hi k ka hissa ho to usay dobara multiply nahin karna.

### Methods ka asal kaam

- **Numerical integration** mein chhote intervals ki tabdeeli jama karte hain. Euler aur RK4 rates se agli state nikaalte hain. Trapezoidal rule do paas wali rates ka average le kar waqt ke farq se multiply karta hai. Nayi infection rate ka area naye log deta hai. I ka area infected person-days deta hai.
- **Differentiation** graph ki dhalan ka andaza hai. Barabar step par andar wali row mein `[I(t+h) − I(t−h)] / (2h)` use hota hai. Ends par aik taraf ki values lete hain. CSV mein unequal steps ke liye qareeb ke teen points ki quadratic ka slope lete hain. Sirf do rows hon to dono ke liye aik hi secant slope hai.
- **Interpolation aur bisection** mein pehle do samples dhoondte hain jin ke darmiyan `βS/N − γ` ka sign badalta hai. Beech mein S ko seedhi line par estimate karte hain. Phir baar baar woh aadha interval rakhte hain jis mein zero hai. Din ke estimate ko bohat decimal places tak likhne se asal model utna accurate nahin ho jaata.
- **Numerical error** ka matlab calculation aur reference mein farq hai. Har same day par I ka farq nikaal kar square karein, sab squares ka average lein phir square root. Ye RMSE hai. Is ki unit log hai. Reference step h/16 hai. Default mein 0.03125 din.
- **Convergence** ka matlab hai ke step chhota karte hue estimate asal solution ke qareeb aaye. Smooth problem mein h aadha karne se pehle order Euler ka error aam tor par aadha aur chauthe order RK4 ka taqreeban 1/16 reh jaata hai. Ye har row ki guarantee nahin.
- **Population conservation** ka matlab `S + I + R = N` hai. Log group badalte hain, total nahin badalta. Screen ki rounded values mein aik ka farq aa sakta hai. Code unrounded values check karta hai.

### Code khol kar kahan dikhayein

[Model](../../core/sir_model.py) mein `derivatives`, [solvers](../../core/numerical_methods.py) mein `solve` aur dono `compute_single_step`, [analysis](../../core/analysis.py) mein `peak_condition`, `first_derivative`, `trapezoid` aur `convergence` dikhayein. [CSV](../../data/dataset_generator.py) mein `observations` aur [PDF](../../core/report_generator.py) mein `generate_pdf_report` hai. [Viva ki practice](VIVA.md) ke liye har jawab se pehle apne alfaaz mein wajah batane ki koshish karein.
