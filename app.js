(() => {
"use strict";
const $ = id => document.getElementById(id);
const symbols = [
  {s:"RELIANCE",p:1248.5},{s:"HDFCBANK",p:1722.2},{s:"INFY",p:1890.4},
  {s:"TCS",p:4125.0},{s:"NIFTY50",p:23850.0},{s:"BANKNIFTY",p:51220.0},{s:"SENSEX",p:78400.0}
];
const words = {
 en:{available:"Available margin",dayPnl:"Day P&L",riskUsed:"Risk used",openTrades:"Open positions",watchlist:"Live simulated watchlist",fastOrder:"Fast order",symbol:"Symbol",side:"Side",product:"Product",quantity:"Quantity",entryPrice:"Entry price (₹)",slMode:"Stop-loss mode",slValue:"Stop-loss value",targetMode:"Target mode",targetValue:"Target value",trail:"Trailing SL (₹)",mode:"Execution mode",riskAmount:"Estimated risk",rewardAmount:"Potential reward",rr:"Risk : Reward",placePaper:"Place paper order",riskControl:"Daily risk control",dailyLimit:"Daily loss limit (₹)",resetPaper:"Reset paper day",adapter:"Navia LIVE adapter",adapterText:"Not connected. Add a secure backend and official API credentials before enabling real execution.",positions:"Open positions",noPositions:"No open positions yet.",history:"Order history",exportCsv:"Export CSV",noHistory:"No orders recorded.",liveConfirm:"Confirm LIVE action",liveWarning:"Live execution is disabled until a secure Navia adapter is configured.",cancel:"Cancel",continue:"Continue"},
 hi:{available:"उपलब्ध मार्जिन",dayPnl:"आज का P&L",riskUsed:"इस्तेमाल जोखिम",openTrades:"खुली पोज़िशन",watchlist:"लाइव सिम्युलेटेड वॉचलिस्ट",fastOrder:"तेज़ ऑर्डर",symbol:"प्रतीक",side:"खरीद / बिक्री",product:"प्रोडक्ट",quantity:"मात्रा",entryPrice:"एंट्री कीमत (₹)",slMode:"स्टॉप-लॉस मोड",slValue:"स्टॉप-लॉस वैल्यू",targetMode:"टार्गेट मोड",targetValue:"टार्गेट वैल्यू",trail:"ट्रेलिंग SL (₹)",mode:"एक्ज़ीक्यूशन मोड",riskAmount:"अनुमानित जोखिम",rewardAmount:"संभावित रिवॉर्ड",rr:"जोखिम : रिवॉर्ड",placePaper:"पेपर ऑर्डर लगाएँ",riskControl:"दैनिक जोखिम नियंत्रण",dailyLimit:"दैनिक नुकसान सीमा (₹)",resetPaper:"पेपर दिन रीसेट करें",adapter:"Navia LIVE adapter",adapterText:"कनेक्ट नहीं है। वास्तविक ऑर्डर से पहले सुरक्षित बैकएंड और आधिकारिक API क्रेडेंशियल जोड़ें।",positions:"खुली पोज़िशन",noPositions:"अभी कोई खुली पोज़िशन नहीं।",history:"ऑर्डर इतिहास",exportCsv:"CSV डाउनलोड",noHistory:"कोई ऑर्डर दर्ज नहीं।",liveConfirm:"LIVE कार्रवाई की पुष्टि",liveWarning:"सुरक्षित Navia adapter कॉन्फ़िगर होने तक लाइव ट्रेडिंग बंद है।",cancel:"रद्द करें",continue:"आगे बढ़ें"}
};
let lang="en", quotes={}, state={cash:100000,positions:[],history:[],realized:0,limit:2000,locked:false};
const fmt=n=>"₹"+Number(n||0).toLocaleString("en-IN",{minimumFractionDigits:2,maximumFractionDigits:2});
const safe=(fn)=>{try{fn()}catch(e){console.error("T-Trade error:",e);}};
function save(){try{localStorage.setItem("tTradeState",JSON.stringify(state))}catch(e){console.warn("Storage unavailable",e)}}
function load(){try{const x=JSON.parse(localStorage.getItem("tTradeState")||"null");if(x&&Array.isArray(x.positions)&&Array.isArray(x.history))state={...state,...x}}catch(e){console.warn("Could not load saved data",e)}}
function translate(){document.documentElement.lang=lang;document.querySelectorAll("[data-i18n]").forEach(el=>{const k=el.dataset.i18n;if(words[lang][k])el.textContent=words[lang][k]});$("langBtn").textContent=lang==="en"?"हिन्दी":"English"}
function initQuotes(){symbols.forEach(x=>quotes[x.s]=x.p)}
function renderWatch(){const host=$("watchlist");host.innerHTML="";symbols.forEach(x=>{const p=quotes[x.s],old=x.p,delta=p-old;const div=document.createElement("div");div.className="quote";div.innerHTML=`<b>${x.s}</b><span class="price">${fmt(p)}</span><span class="${delta>=0?"positive":"negative"}">${delta>=0?"+":""}${(delta/old*100).toFixed(2)}% <small>SIM</small></span>`;host.append(div)})}
function render(){safe(()=>{const unreal=state.positions.reduce((a,p)=>a+livePnl(p),0),day=state.realized+unreal;
if(day<=-state.limit)state.locked=true;
$("marginStat").textContent=fmt(state.cash);$("pnlStat").textContent=fmt(day);$("pnlStat").className=day>=0?"positive":"negative";
$("riskStat").textContent=fmt(Math.max(0,-day))+" / "+fmt(state.limit);$("openStat").textContent=state.positions.length;
$("positionCount").textContent=state.positions.length;$("emptyPositions").hidden=state.positions.length>0;
$("positionsBody").innerHTML=state.positions.map(p=>{const pnl=livePnl(p);return `<tr><td>${p.symbol}</td><td>${p.side}</td><td>${p.qty}</td><td>${fmt(p.entry)}</td><td>${fmt(quotes[p.symbol]||p.entry)}</td><td>${fmt(p.sl)} / ${fmt(p.target)}</td><td class="${pnl>=0?"positive":"negative"}">${fmt(pnl)}</td><td><button class="btn" data-close="${p.id}">Exit</button></td></tr>`}).join("");
$("emptyHistory").hidden=state.history.length>0;
$("historyBody").innerHTML=state.history.slice().reverse().map(h=>`<tr><td>${h.time}</td><td>${h.symbol}</td><td>${h.side}</td><td>${h.product}</td><td>${h.qty}</td><td>${h.status}</td><td class="${h.pnl>=0?"positive":"negative"}">${fmt(h.pnl)}</td></tr>`).join("");
const used=Math.max(0,-day);$("riskMeterFill").style.width=Math.min(100,used/state.limit*100)+"%";
$("riskMessage").textContent=state.locked?"Daily loss limit reached. New paper orders are locked.":"Risk lock is inactive.";
$("riskMeterFill").style.background=state.locked?"#c43b3b":"#16834a";
$("placeBtn").disabled=state.locked;
$("placeBtn").textContent=$("tradeMode").value==="LIVE"?"Review LIVE request":"Place paper order";
$("connection").textContent=$("tradeMode").value==="LIVE"?"LIVE NOT CONNECTED":"PAPER MODE";
})}
function livePnl(p){const ltp=quotes[p.symbol]||p.entry;return (ltp-p.entry)*(p.side==="BUY"?1:-1)*p.qty}
function calcLevel(mode,val,entry,side,isTarget){if(mode==="price")return val;const dist=mode==="percent"?entry*val/100:val;return entry+(side==="BUY"?(isTarget?dist:-dist):(isTarget?-dist:dist))}
function preview(){safe(()=>{const sym=$("symbol").value,entry=Number($("entry").value)||quotes[sym]||0,qty=Math.max(1,Number($("qty").value)||1),side=$("side").value;
const sl=calcLevel($("slMode").value,Number($("slValue").value),entry,side,false),tg=calcLevel($("targetMode").value,Number($("targetValue").value),entry,side,true);
const risk=Math.abs(entry-sl)*qty,reward=Math.abs(tg-entry)*qty;
$("riskPreview").textContent=fmt(risk);$("rewardPreview").textContent=fmt(reward);$("rrPreview").textContent="1 : "+(risk? (reward/risk).toFixed(2):"—");
})}
function addHistory(p,status,pnl=0){state.history.push({time:new Date().toLocaleString(),symbol:p.symbol,side:p.side,product:p.product,qty:p.qty,status,pnl});}
function beep(){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.value=.06;o.start();o.stop(c.currentTime+.18)}catch(e){}}
function placePaper(){const symbol=$("symbol").value,side=$("side").value,product=$("product").value,qty=Math.floor(Number($("qty").value)),entry=Number($("entry").value)||quotes[symbol];
if(!symbol||!Number.isFinite(qty)||qty<1||!Number.isFinite(entry)||entry<=0)throw Error("Check symbol, quantity and entry price.");
const sl=calcLevel($("slMode").value,Number($("slValue").value),entry,side,false),target=calcLevel($("targetMode").value,Number($("targetValue").value),entry,side,true),risk=Math.abs(entry-sl)*qty;
if(sl<=0||target<=0||Math.abs(entry-sl)<.001||Math.abs(target-entry)<.001)throw Error("SL and target must be valid and different from entry.");
if(risk>state.limit)throw Error("Estimated risk exceeds the daily loss limit.");
const p={id:Date.now()+Math.random(),symbol,side,product,qty,entry,sl,target,trail:Math.max(0,Number($("trail").value)||0),best:entry};
state.positions.push(p);addHistory(p,"OPEN");save();beep();render();}
function exitPosition(id,reason="EXIT"){const i=state.positions.findIndex(p=>String(p.id)===String(id));if(i<0)return;const p=state.positions.splice(i,1)[0],price=quotes[p.symbol]||p.entry,pnl=(price-p.entry)*(p.side==="BUY"?1:-1)*p.qty;state.realized+=pnl;addHistory(p,reason,pnl);if(state.realized<=-state.limit)state.locked=true;save();render();}
function updatePrices(){symbols.forEach(x=>{const old=quotes[x.s];quotes[x.s]=Math.max(.05,old*(1+(Math.random()-.49)*.0018))});
state.positions.slice().forEach(p=>{const price=quotes[p.symbol]||p.entry;if(p.trail>0){if(p.side==="BUY"){p.best=Math.max(p.best,price);p.sl=Math.max(p.sl,p.best-p.trail)}else{p.best=Math.min(p.best,price);p.sl=Math.min(p.sl,p.best+p.trail)}}
const stop=p.side==="BUY"?price<=p.sl:price>=p.sl,target=p.side==="BUY"?price>=p.target:price<=p.target;if(stop||target){exitPosition(p.id,stop?"STOP LOSS":"TARGET");beep()}});
renderWatch();render();save();}
function exportCSV(){const rows=[["Time","Symbol","Side","Product","Qty","Status","PnL"],...state.history.map(h=>[h.time,h.symbol,h.side,h.product,h.qty,h.status,h.pnl])];const csv=rows.map(r=>r.map(v=>`"${String(v??"").replaceAll('"','""')}"`).join(",")).join("\n");const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([csv],{type:"text/csv"}));a.download="t-trade-history.csv";a.click();URL.revokeObjectURL(a.href)}
async function liveAdapter(){// Safe stub: credentials must stay on a secured server, never in this browser app.
throw new Error("Navia LIVE adapter is not configured. No live order was sent.");}
function init(){load();initQuotes();$("dailyLimit").value=state.limit;$("symbol").innerHTML=symbols.map(x=>`<option value="${x.s}">${x.s}</option>`).join("");$("entry").value=quotes[$("symbol").value];
$("symbol").addEventListener("change",()=>{$("entry").value=quotes[$("symbol").value];preview()});
["side","qty","entry","slMode","slValue","targetMode","targetValue","trail"].forEach(id=>$(id).addEventListener("input",preview));
$("langBtn").addEventListener("click",()=>{lang=lang==="en"?"hi":"en";translate()});
$("tradeMode").addEventListener("change",()=>{const live=$("tradeMode").value==="LIVE";$("modeNote").textContent=live?"LIVE is not connected. The app will not send real orders.":"Paper trading uses simulated prices. No real order is sent.";render()});
$("placeBtn").addEventListener("click",()=>safe(()=>{if($("tradeMode").value==="LIVE"){$("confirmText").textContent="A LIVE order request was selected for "+$("symbol").value+". The adapter is currently disconnected.";if(typeof $("confirmDialog").showModal==="function")$("confirmDialog").showModal();else alert("LIVE adapter is not connected. No order was sent.");return;}placePaper()}));
$("positionsBody").addEventListener("click",e=>{const b=e.target.closest("[data-close]");if(b)exitPosition(b.dataset.close)});
$("dailyLimit").addEventListener("change",()=>{state.limit=Math.max(1,Number($("dailyLimit").value)||2000);state.locked=Math.max(0,-state.realized)>=state.limit;save();render()});
$("resetDay").addEventListener("click",()=>{if(confirm("Reset paper P&L, positions and order history?")){state={...state,cash:100000,positions:[],history:[],realized:0,locked:false};save();render()}});
$("csvBtn").addEventListener("click",exportCSV);
$("confirmLive").addEventListener("click",e=>{e.preventDefault();$("confirmDialog").close();safe(()=>liveAdapter().catch(err=>alert(err.message)))});
$("symbol").dispatchEvent(new Event("change"));translate();renderWatch();render();
if("serviceWorker"in navigator)navigator.serviceWorker.register("./sw.js").catch(e=>console.warn("SW unavailable",e));
setInterval(updatePrices,2200);
}
document.addEventListener("DOMContentLoaded",()=>safe(init));
})();