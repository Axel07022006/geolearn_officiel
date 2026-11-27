<script setup>
import { computed } from 'vue';
import { regions, territories } from '../data/mapShapes';
import { locale } from '../i18n';
const props=defineProps({state:Object,stamp:Object,side:String,number:Number});
const fr=computed(()=>locale.value==='fr');
const shape=computed(()=>regions.find(s=>s.slug===props.state.slug)||territories.find(s=>s.slug===props.state.slug));
const bounds=computed(()=>{
  const s=shape.value;
  if(!s.d)return `${s.x-s.r*2} ${s.y-s.r*2} ${s.r*4} ${s.r*4}`;
  const n=s.d.match(/-?\d*\.?\d+/g).map(Number),xs=n.filter((_,i)=>i%2===0),ys=n.filter((_,i)=>i%2===1);
  const x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y,p=Math.max(w,h)*.13;
  return `${x-p} ${y-p} ${w+2*p} ${h+2*p}`;
});
const date=computed(()=>{const d=new Date(props.stamp?.earnedAt);return Number.isNaN(d.getTime())?'':d.toLocaleDateString(fr.value?'fr-FR':'en-GB',{day:'numeric',month:'short',year:'numeric'});});
</script>
<template>
  <section class="leaf" :class="`leaf--${side}`">
    <template v-if="side==='left'">
      <p class="eyebrow">{{ fr?'CARNET D’EXPLORATION':'EXPLORER’S PASSPORT' }}</p>
      <h2>{{ state.name }}</h2>
      <span class="territory">{{ state.isFederalTerritory?(fr?'Territoire fédéral':'Federal territory'):(fr?'État de Malaisie':'Malaysian state') }}</span>
      <svg class="silhouette" :viewBox="bounds" aria-hidden="true"><path v-if="shape.d" :d="shape.d"/><circle v-else :cx="shape.x" :cy="shape.y" :r="shape.r"/></svg>
      <p class="description">{{ fr?state.fr:state.description }}</p>
      <span class="page-number">{{ String(number).padStart(2,'0') }} / 16</span>
    </template>
    <template v-else>
      <p class="eyebrow">{{ fr?'LE TAMPON DE TON ÉTAPE':'YOUR JOURNEY STAMP' }}</p>
      <div class="stamp" :class="{earned:stamp}">
        <svg viewBox="0 0 220 220" aria-hidden="true">
          <circle cx="110" cy="110" r="99"/><circle cx="110" cy="110" r="90" stroke-dasharray="2 5"/>
          <path v-if="stamp" d="m76 108 23 23 48-49" class="check"/>
          <g v-else><rect x="87" y="99" width="46" height="37" rx="6"/><path d="M96 99V87a14 14 0 0 1 28 0v12"/></g>
          <path d="M53 151h114M72 67h76"/>
        </svg>
        <span class="stamp-top">{{ state.name.toLocaleUpperCase(fr?'fr':'en') }}</span>
        <strong class="stamp-bottom">{{ stamp?(fr?'VALIDÉ':'COMPLETED'):(fr?'À DÉBLOQUER':'TO UNLOCK') }}</strong>
      </div>
      <h3>{{ stamp?(fr?'Une étape accomplie !':'Another stop completed!'):(fr?'Ton prochain tampon ?':'Your next stamp?') }}</h3>
      <p>{{ stamp?(fr?'Premier quiz réussi le ':'First quiz passed on ')+date:(fr?'Réussis un quiz sur cet État avec au moins 70 % de bonnes réponses. Tous les thèmes comptent.':'Pass a quiz for this state with at least 70% correct answers. Any theme counts.') }}</p>
      <span v-if="stamp" class="record">{{ fr?'Meilleur score':'Best score' }} : {{ stamp.bestPercentage }} %</span>
      <span class="page-number">{{ fr?'Une réussite, un souvenir.':'One achievement, one memory.' }}</span>
    </template>
  </section>
</template>
<style scoped>
.leaf{height:100%;min-height:440px;box-sizing:border-box;padding:32px 34px 40px;position:relative;display:flex;flex-direction:column;align-items:center;text-align:center;color:#254436;background:#fff8e7;background-image:repeating-linear-gradient(0deg,transparent,transparent 31px,#aa87500a 32px);overflow:hidden}
.leaf--left{background-color:#f4e9d0;background-image:linear-gradient(90deg,transparent 92%,#77572a20);border-radius:12px 0 0 12px}.leaf--right{background-image:linear-gradient(90deg,#77572a1f,transparent 8%);border-radius:0 12px 12px 0}
.eyebrow{font-size:10px;letter-spacing:2px;font-weight:800;color:#8a6a14;margin:0 0 14px}.leaf h2{font-family:var(--font-display,Georgia,serif);font-size:clamp(25px,3vw,40px);line-height:1.1;margin:0 0 8px}.territory{font-size:12px;color:#806a45}.silhouette{width:160px;height:150px;margin:20px 0;fill:#345d48;filter:drop-shadow(3px 5px 0 #c7b78c)}.description{font-size:14px;line-height:1.6;max-width:310px;margin:0}.page-number{font-size:11px;color:#907749;margin-top:auto;padding-top:24px;letter-spacing:1px}.leaf h3{font:600 23px var(--font-display,Georgia,serif);margin:8px 0}.leaf--right>p:not(.eyebrow){max-width:280px;font-size:14px;line-height:1.6;margin:5px 0}.record{font-size:12px;font-weight:700;margin-top:12px;color:#8a6a14}
.stamp{width:200px;max-width:100%;aspect-ratio:1;height:auto;position:relative;margin:10px 0 16px;color:#b0a389;transform:rotate(-8deg)}.stamp svg{width:100%;height:100%;fill:none;stroke:currentColor;stroke-width:2}.stamp .check{stroke-width:7;stroke-linecap:round;stroke-linejoin:round}.stamp-top,.stamp-bottom{position:absolute;left:0;width:100%;font-size:9px;letter-spacing:1.3px;top:33px}.stamp-bottom{top:auto;bottom:32px;font-size:12px}.stamp.earned{color:#35634d;filter:drop-shadow(1px 1px 0 #35634d22)}
@media(max-width:600px){.leaf{padding:20px 12px 30px;min-height:410px}.eyebrow{font-size:8px;letter-spacing:1px}.silhouette{width:110px;height:130px}.description,.leaf--right>p:not(.eyebrow){font-size:12px}.stamp{width:145px;height:145px;margin-top:18px}.stamp-top{top:24px;font-size:6px}.stamp-bottom{bottom:23px;font-size:9px}.leaf h3{font-size:19px}.page-number{font-size:9px}}
</style>
