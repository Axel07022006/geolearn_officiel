<script setup>
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import { auth, request } from '../auth';
import { locale } from '../i18n';
import { playerError } from '../player';
import { passportStates as states } from '../data/passport';
import PassportLeaf from '../components/PassportLeaf.vue';
import MalaysiaMap from '../components/MalaysiaMap.vue';
const route=useRoute(),router=useRouter(),fr=computed(()=>locale.value==='fr');
const index=ref(0),target=ref(null),direction=ref(1),stamps=ref([]),loading=ref(false),error=ref('');
const turning=computed(()=>target.value!==null),current=computed(()=>states[index.value]);
const stampFor=state=>stamps.value.find(s=>s.state===state.slug);
const leftIndex=computed(()=>turning.value&&direction.value<0?target.value:index.value);
const rightIndex=computed(()=>turning.value&&direction.value>0?target.value:index.value);
let timer,requestId=0,media;
function finish(){
  if(target.value===null)return;
  index.value=target.value;target.value=null;clearTimeout(timer);
  router.replace({name:'passport',query:{...route.query,state:current.value.slug}});
}
function turn(next){
  if(turning.value||next<0||next>=states.length||next===index.value)return;
  direction.value=next>index.value?1:-1;target.value=next;
  if(media?.matches){finish();return;}
  timer=setTimeout(finish,850);
}
function selectState(slug){turn(states.findIndex(s=>s.slug===slug));}
watch(()=>route.query.state,slug=>{const i=states.findIndex(s=>s.slug===slug);if(i>=0&&!turning.value)index.value=i;},{immediate:true});
async function load(){
  const run=++requestId,userId=auth.user?.id;
  stamps.value=[];error.value='';loading.value=Boolean(userId);
  if(!userId)return;
  try{const data=await request('/api/account/passport');if(run===requestId&&auth.user?.id===userId)stamps.value=data.stamps;}
  catch(e){if(run===requestId)error.value=playerError(e);}
  finally{if(run===requestId)loading.value=false;}
}
watch(()=>auth.user?.id,load,{immediate:true});
function keys(e){
  if(e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.closest('input,textarea,select,button,a,[contenteditable]'))return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(index.value+(e.key==='ArrowRight'?1:-1));}
}
onMounted(()=>{media=window.matchMedia('(prefers-reduced-motion: reduce)');});
onBeforeUnmount(()=>{clearTimeout(timer);requestId++;});
</script>
<template>
  <section class="passport" @keydown="keys">
    <header class="passport-header">
      <div><h1>{{ fr?'Passeport':'Passport' }}</h1><p>{{ fr?'Un État, un quiz réussi, un nouveau tampon.':'One state, one quiz passed, one new stamp.' }}</p></div>
      <div class="collection"><strong>{{ stamps.length }} / 16</strong><span>{{ fr?'tampons collectionnés':'stamps collected' }}</span><progress :value="stamps.length" max="16" :aria-label="fr?'Collection de tampons':'Stamp collection'"/></div>
    </header>
    <p v-if="loading" role="status">{{ fr?'Ouverture de ton passeport…':'Opening your passport…' }}</p>
    <p v-if="error" class="notice" role="alert">{{ error }} <button type="button" @click="load">{{ fr?'Réessayer':'Retry' }}</button></p>
    <p v-if="!auth.user" class="notice"><router-link :to="{path:'/login',query:{redirect:route.fullPath}}">{{ fr?'Connecte-toi':'Sign in' }}</router-link> {{ fr?'pour collectionner tes tampons avec tes résultats de quiz.':'to collect stamps from your quiz results.' }}</p>
    <div class="journey-tools"><label for="passport-state">{{ fr?'Ton escale':'Your stop' }}</label><select id="passport-state" :value="current.slug" :disabled="turning" @change="selectState($event.target.value)"><option v-for="s in states" :key="s.slug" :value="s.slug">{{ s.name }}{{ stampFor(s)?' ✓':'' }}</option></select><span>{{ index+1 }} / 16</span></div>
    <section class="book-shell" :aria-label="fr?'Carnet de tampons':'Stamp book'" :aria-busy="turning">
      <div class="book">
        <PassportLeaf :state="states[leftIndex]" :stamp="stampFor(states[leftIndex])" side="left" :number="leftIndex+1"/>
        <PassportLeaf :state="states[rightIndex]" :stamp="stampFor(states[rightIndex])" side="right" :number="rightIndex+1"/>
        <div v-if="turning" class="turning-leaf" :class="direction>0?'forward':'backward'" aria-hidden="true" inert @animationend.self="finish">
          <div class="face front"><PassportLeaf :state="current" :stamp="stampFor(current)" :side="direction>0?'right':'left'" :number="index+1"/></div>
          <div class="face back"><PassportLeaf :state="states[target]" :stamp="stampFor(states[target])" :side="direction>0?'left':'right'" :number="target+1"/></div>
        </div>
      </div>
      <footer class="book-footer">
        <button class="page-arrow previous" type="button" :disabled="turning||index===0" :aria-label="fr?'État précédent':'Previous state'" @click="turn(index-1)"><svg viewBox="0 0 60 48" aria-hidden="true"><path d="M50 35C49 12 27 11 12 23m0 0 5-15m-5 15 17 7"/></svg></button>
        <router-link class="quiz-link" :to="{name:'quiz-state',params:{slug:current.slug}}">{{ stampFor(current)?(fr?'Rejouer un quiz':'Play another quiz'):(fr?'Gagner ce tampon':'Earn this stamp') }} <span aria-hidden="true">↗</span></router-link>
        <button class="page-arrow next" type="button" :disabled="turning||index===15" :aria-label="fr?'État suivant':'Next state'" @click="turn(index+1)"><svg viewBox="0 0 60 48" aria-hidden="true"><path d="M10 35C11 12 33 11 48 23m0 0-5-15m5 15-17 7"/></svg></button>
      </footer>
    </section>
    <p class="location" role="status" aria-live="polite">{{ fr?'Escale actuelle :':'Current stop:' }} <strong>{{ current.name }}</strong></p>
    <section class="passport-map" :aria-label="fr?'Carte de ton escale':'Map of your current stop'">
      <MalaysiaMap :states="states" :selected="current.slug" @select="selectState"/>
      <p>{{ fr?'Clique aussi sur la carte pour ouvrir la page d’un État.':'You can also click the map to open a state’s page.' }}</p>
    </section>
    <p class="rules">{{ fr?'Un quiz réussi à 70 % minimum sur un État débloque son tampon, quel que soit le thème ou le nombre de questions. Les quiz « Tous les États », Ouest et Est ne débloquent pas de tampon local. Réinitialiser ta progression dans Scores remet aussi le passeport à zéro.':'Pass a state quiz with at least 70%, in any theme and with any question count, to unlock its stamp. All states, West and East quizzes do not unlock local stamps. Resetting progress in Scores also clears your passport.' }}</p>
  </section>
</template>
<style scoped>
.passport{max-width:1100px;margin:auto;padding:34px 30px 50px}.passport-header{display:flex;justify-content:space-between;align-items:center;gap:24px;margin-bottom:28px}.passport h1{font:700 clamp(42px,5.2vw,68px) var(--font-display,Georgia,serif);color:var(--gold,#8a6a14);margin:0 0 10px}.passport-header p{margin:0;color:#796746}.collection{min-width:165px;display:grid;gap:5px;font-size:12px;color:#76633e}.collection strong{font:700 30px var(--font-display,Georgia,serif);color:#254436}.collection progress{width:100%;height:9px;accent-color:#8a6a14}.notice{padding:14px 18px;background:#fff4d5;border:1px solid #d5bf8f;border-radius:12px}.notice a{font-weight:700;color:#6f5414}.journey-tools{display:flex;gap:14px;align-items:center;font-size:13px;margin-bottom:20px}.journey-tools label{font-weight:700}.journey-tools select{max-width:240px;padding:9px 14px;border:1px solid #b8a279;background:#fffbf2;color:#254436;border-radius:9px}.journey-tools>span{margin-left:auto;color:#806a45}
.book-shell{padding:10px 10px 0;background:#204633;border:1px solid #4b6a49;border-radius:19px 19px 30px 30px;box-shadow:0 8px 0 #142d22,0 20px 35px #30220e1a}.book{display:grid;grid-template-columns:1fr 1fr;position:relative;perspective:2000px;isolation:isolate}.book:after{content:'';position:absolute;left:50%;top:0;bottom:0;width:1px;background:#86693a66;pointer-events:none;z-index:4}.turning-leaf{position:absolute;top:0;bottom:0;width:50%;z-index:3;transform-style:preserve-3d;animation-duration:.7s;animation-timing-function:cubic-bezier(.3,.15,.35,1);animation-fill-mode:forwards}.forward{left:50%;transform-origin:left;animation-name:forward}.backward{left:0;transform-origin:right;animation-name:backward}.face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden}.back{transform:rotateY(180deg)}@keyframes forward{to{transform:rotateY(-180deg)}}@keyframes backward{to{transform:rotateY(180deg)}}
.book-footer{display:flex;align-items:center;justify-content:space-between;padding:14px 12px 18px;gap:10px}.page-arrow{width:62px;height:52px;display:grid;place-items:center;padding:0;border:1px solid #dfbc6f;border-radius:47% 53% 44% 56%;color:#173d2e;background:#e6bc62;box-shadow:0 4px 0 #0c2419;cursor:pointer;transition:transform .18s,box-shadow .18s}.page-arrow:hover:enabled{transform:translateY(-4px) rotate(-5deg);box-shadow:0 8px 0 #0c2419}.page-arrow.next:hover:enabled{transform:translateY(-4px) rotate(5deg)}.page-arrow:active:enabled{transform:translateY(2px);box-shadow:0 2px 0 #0c2419}.page-arrow:disabled{opacity:.35;cursor:default}.page-arrow svg{width:44px;fill:none;stroke:currentColor;stroke-width:4;stroke-linecap:round;stroke-linejoin:round}.quiz-link{color:#f7df9a;text-decoration:none;font-weight:700;border-bottom:1px solid #e6bc6260;padding:9px 0;font-size:14px}.quiz-link:hover{color:#fff6db}.page-arrow:focus-visible,.quiz-link:focus-visible{outline:3px solid #fff4ce;outline-offset:5px}.location{text-align:center;margin:32px 0 18px;font-size:15px;color:#796746}.location strong{color:#254436}.passport-map{max-width:830px;margin:auto}.passport-map>p{text-align:center;font-size:12px;color:#806a45}.passport-map :deep(.map-corner-vine){display:none}.passport-map :deep(.map__state.is-selected){fill:#e7bd65;stroke:#fff5d5;stroke-width:2}.passport-map :deep(.map__dot.is-selected){fill:#e7bd65;stroke-width:3}.rules{max-width:800px;margin:24px auto 0;font-size:12px;line-height:1.7;color:#806a45}
@media(max-width:650px){.passport{padding:24px 12px 40px}.passport-header{align-items:flex-start;gap:12px}.passport-header p{font-size:12px;line-height:1.5}.collection{min-width:100px;font-size:10px}.collection strong{font-size:25px}.book-shell{padding:6px 6px 0}.book-footer{padding:12px 4px}.quiz-link{font-size:12px}.page-arrow{width:46px;height:42px}.page-arrow svg{width:34px}.journey-tools{gap:8px}.journey-tools select{max-width:190px}}
@media(prefers-reduced-motion:reduce){.turning-leaf{animation-duration:.001s}.page-arrow{transition:none}}
</style>
