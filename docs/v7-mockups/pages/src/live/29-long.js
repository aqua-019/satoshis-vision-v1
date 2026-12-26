/* the long price line: CoinGecko's 120 points since May 2014, the single days we looked up, and the last year day by day */
const ATHT_=Date.UTC(2026,0,14,11,34);
const U=(y,m,d)=>Date.UTC(y,m-1,d);
const DAYS=[[U(2015,1,13)+576e5,.216],[U(2017,12,21),434.52],[U(2018,1,8),420.89],[U(2018,1,9),542.33],[U(2018,1,10),455.13],[U(2018,12,15),38.62],[U(2020,3,13),33.38],[U(2021,5,7),422.66],[U(2021,5,8),456.46],[U(2022,6,19),104.21],[U(2024,2,7),104.71],[U(2025,1,1),193.24]];
const LONG=(()=>{const T0=MK.m.t0,st=(MK.m.t1-MK.m.t0)/119,a=MK.m.p.map((v,i)=>[T0+i*st,v]).filter(p=>p[0]<MK.d.t0-1e8).concat(DAYS,MK.d.p.map((v,i)=>[MK.d.t0+i*864e5,v]).filter(p=>p[0]<MK.m.t1),[[ATHT_,797.73],[U(2026,12,5)+82800e3,241.47],[MK.m.t1+2e7,396.57]]);return a.sort((x,y)=>x[0]-y[0])})();
const priceAt=t=>{let a=0,b=LONG.length-1;if(t<=LONG[0][0])return LONG[0][1];if(t>=LONG[b][0])return LONG[b][1];while(b-a>1){const m=(a+b)>>1;LONG[m][0]<=t?a=m:b=m}const f=(t-LONG[a][0])/(LONG[b][0]-LONG[a][0]);return Math.exp(Math.log(LONG[a][1])*(1-f)+Math.log(LONG[b][1])*f)};
