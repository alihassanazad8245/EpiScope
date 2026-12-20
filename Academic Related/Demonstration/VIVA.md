# Viva ki practice

Har sawal ka pehla jumla bol kar ruk jayein. Agar instructor “kaise?” poochhein to misaal dikhayein. Pehle [practical demo](DEMO.md) aik dafa khud chala lein.

## Masla aur model

**1. Is project ka practical sawal kya hai?**  
Band community mein aik waqt par kitne log infected ho sakte hain aur sab se zyada cases kis waqt honge? Is se mukhtalif assumptions ka asar dekhte hain.

**2. Project 13 kyun chuna?**  
Is mein aik hi problem par equations banana, do numerical solutions nikaalna aur error check karna mumkin hai. Har result ko graph aur table mein dekh sakte hain.

**3. SIR kya hai?**  
S walon ko infection lag sakta hai. I wale abhi infected hain. R wale recover ho chuke hain aur is model mein dobara susceptible nahin bante.

**4. Closed population ka matlab sab ghar mein band hain?**  
Nahin. Log aapas mein milte hain. Closed ka matlab total N mein births, deaths ya aane jaane se tabdeeli nahin hoti.

**5. Infection kaise phailta hai?**  
Model mein βSI/N log per day S se I mein jaate hain. Agar S ya I zero ho to ye rate bhi zero hai. N se divide karne se I/N infected logon ka hissa ban jaata hai.

**6. Recovery ka asar kya hai?**  
γI log per day I se R mein jaate hain. Is liye dI/dt = βSI/N − γI. Agar doosri rate bari ho to I ghatta hai, chahe kuch naye infections ab bhi aa rahe hon.

**7. Kya α, β aur γ teeno use kiye hain?**  
Hamara code sirf β aur γ leta hai. Koi alag exposed group ya α parameter nahin hai.

**8. R₀ teen ho to kya har shakhs lazmi teen logon ko infect karega?**  
Nahin. Ye poori tarah susceptible community mein model ka average hai. Shuru mein effective ratio 3 × 9,990 / 10,000 = 2.997 hai.

**9. Peak par kya zero hota hai?**  
I ki net rate zero hoti hai. Jab I positive ho to βS/N = γ. Default mein S taqreeban 3,333.33 hota hai. I khud zero nahin hota.

## Calculation aur checking

**10. Numerical methods kyun chahiye?**  
S aur I aik doosre ki rates badalte rehte hain. Har waqt ki teeno values ke liye hum chhote steps mein coupled equations solve karte hain. Peak ki alag formula se poori time series nahin milti.

**11. Built-in solver use kiya hai?**  
App ke dono solvers Python mein khud likhe hain. [Yahan](../../core/numerical_methods.py) Euler ki aik slope aur RK4 ki chaar stages dikha sakte hain. SciPy ka alag solver sirf audit mein jawab check karne ke liye chalaya tha.

**12. Dono answers kyun badalte hain?**  
Euler poora step shuru ki slope par leta hai. RK4 do midpoint aur aik end estimate bhi leta hai. Curve murti hai to in approximations ka farq aglay steps mein jama hota hai.

**13. RK4 hamesha best hai?**  
Aik RK4 step mein chaar dafa rates nikalti hain. Euler mein aik dafa. Default par RK4 zyada qareeb hai. Bohat chhote step par rounding aur bohat baray step par approximation ka asar ho sakta hai.

**14. Day 29.5 par 225.19 kya hai?**  
Usi din Euler aur RK4 ke I counts ka absolute farq. Ye dono ke peak counts ka farq nahin. Is se akelay nahin pata chalta ke kaunsa result behtar hai.

**15. Accuracy kaise check ki?**  
Pehle RK4 ko h/16 par chalaya. Har method ko sirf same timings par us reference se compare kiya. Default mein 181 points par Euler ka RMSE 98.27 aur RK4 ka taqreeban 0.001282 log tha. Reference bhi approximate hai.

**16. Agar β zero kar dein to exact check kya hai?**  
Naye cases nahin aate. S constant aur I(t) = I(0) exp(−γt) hota hai. Agar I(0) = 100 aur γ = 0.2 ho to 10 din baad 100 exp(−2) ≈ 13.53. Ye test code mein hai.

**17. Population constant hai to answer theek hai?**  
Ye zaroori check hai magar kaafi nahin. Dono methods ka total 10,000 reh sakta hai aur peak phir bhi aik din aagay peechay aa sakti hai.

**18. Day 38.5 aur 38.358 mein kaunsa durust hai?**  
38.5 saved samples ka high hai. 38.358 interpolated S par threshold ka andaza hai. Alag high-accuracy check mein waqt 38.3553 ke qareeb tha. Teenon ka tareeqa alag hai.

**19. Bisection ki zaroorat thi jab seedhi line hai?**  
Seedhi line par direct formula bhi chal sakta hai. Bisection se bracket, sign change aur stopping tolerance ko practically demonstrate karte hain. Ye asli solver ki ghalti khatam nahin karti.

**20. Pehli row ki change 1.9899 hai aur pehli slope 1.997 kyun?**  
1.997 equations se shuru ki instantaneous rate hai. Table ka 1.9899 paas ki RK4 rows se finite difference hai. Dono aik hi quantity ko do tareeqon se nikaal rahe hain.

**21. Trapezoidal answer S ki kami se alag kyun hai?**  
Trapezoids samples ke darmiyan rate ko seedha maante hain. Default par S ki kami 9,375.02 aur area 9,375.00 hai. Bara step ho to area zyada bhi aa sakta hai. App aisi surat mein warning deti hai agar integral shuru ke S se bhi barh jaaye.

**22. Gaussian elimination ya har lab kyun nahin use ki?**  
Euler aur RK4 explicit hain. Agli values ke liye simultaneous linear system solve nahin karna parta. Har extra method ka apna sawal hona chahiye.

## Data, results aur boundaries

**23. Default 10,000 kis shehar ka data hai?**  
Ye simple teaching example hai. 10,000 ka 1% seedha 100 hota hai. Apni community ke counts manually badal sakte hain.

**24. CSV mein kya hona chahiye?**  
`day,susceptible,infected,recovered` isi order mein. Din barhte jaayein, values non-negative hon aur total constant ho. Missing row values, duplicate din ya badalta total reject hota hai.

**25. CSV ne rates seekhi hain?**  
Nahin. File ki rows alag graph aur table mein aati hain. Rates aur PDF simulator ki last run ke rehte hain. Sample 25 infected se shuru hua tha, is liye us ka high 3,247 day 31 par alag hai.

**26. COVID ke daily reported cases hi I kyun nahin?**  
Daily cases sirf us din report hone wale naye cases hain. I mein pehle ke log bhi hain jo abhi recover nahin hue. Missing recovered counts ko zero maan lena misleading hota.

**27. 88,529.5 person-days kaise ho sakte hain jab N sirf 10,000 hai?**  
Aik banda 5 din infected ho to 5 person-days milte hain. Ye I ke graph ka area hai. Har din usi bande ko dobara count kiya ja sakta hai.

**28. Agar I(0) zero ho ya duration kam ho?**  
I(0) zero ho to andar se infection shuru nahin hota. Agar last din par I barh raha ho to **Pending** aata hai. Is ka matlab hai ke peak dekhne ke liye aur din chahiye.

**29. Hospital capacity aur real prediction kyun nahin?**  
Infected hona aur hospital mein admit hona alag baatein hain. Admission rate aur stay ka data chahiye. Model mein rates fixed, mixing uniform aur immunity permanent hai. Asal duniya mein ye assumptions badal sakti hain.

**30. Academic contribution kya hai?**  
Hum ne real sawal ko teen equations mein likha, dono solvers implement kiye aur unke results ko step size, conservation, known solution aur independent check se parakha. Graph in calculations ko samajhne mein madad karta hai.
