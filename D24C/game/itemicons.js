// Field journal illustrations. The same silhouettes are used in prompts and inventory.
const fieldIllustrations={
 apple:`<path fill="#e34c32" d="M24 15C7 5 2 21 8 34C13 46 19 43 24 41C30 44 37 44 41 31C45 16 35 8 24 15Z"/>
 <path fill="#ff8060" stroke="none" d="M11 28Q6 12 22 17C24 20 32 15 36 19Q19 18 15 33Z"/>
 <path fill="#ad3424" stroke="none" d="M13 36Q23 42 34 32L40 25Q38 45 24 39Q16 43 13 36"/>
 <path d="M24 18Q24 9 29 5M20 18Q23 20 27 18" fill="none"/>
 <path fill="#8ebc40" d="M23 13Q12 16 10 5Q20 3 23 13Z"/>
 <path d="M13 26Q13 22 16 21" stroke="#fff5d3" fill="none" stroke-width="3"/>`,
 bread:`<path fill="#dc822c" d="M5 30C4 21 24 5 34 6C43 6 47 17 39 27C33 35 19 44 12 41Q4 39 5 30Z"/>
 <path fill="#ffbc52" stroke="none" d="M8 31Q9 20 25 11Q38 3 41 15Q39 24 21 34Q9 40 8 31"/>
 <path fill="#a75924" d="M25 11Q34 13 32 21Q30 16 22 14M17 17Q26 19 24 26L14 20M10 24Q18 26 17 32L8 27" stroke-width="1.5"/>
 <path d="M31 10Q36 9 38 12M11 32L13 34" stroke="#ffe9aa" fill="none" stroke-width="3"/>`,
 berry:`<path fill="#7da833" d="M23 21Q9 18 9 7Q20 5 25 16Q27 6 40 5Q40 19 23 21Z"/>
 <path d="M16 11L24 19L34 11" fill="none" stroke-width="1.6"/>
 <circle cx="23" cy="23" r="9" fill="#aa3870"/><circle cx="35" cy="29" r="8" fill="#844c92"/>
 <circle cx="13" cy="30" r="9" fill="#ce3659"/><circle cx="26" cy="35" r="9" fill="#ba2f50"/>
 <path d="M9 29L11 27M20 21L22 20M23 33L25 32M33 26L35 26" stroke="#ffb9bf" stroke-width="3.2"/>`,
 water:`<path fill="#dea259" d="M19 14L17 5Q23 2 31 5L29 14"/>
 <path fill="#5ab7bd" d="M18 12H30V16Q40 20 40 32Q40 44 24 44Q8 44 8 32Q8 20 18 16Z"/>
 <path fill="#347e94" stroke="none" d="M12 34Q25 43 36 24Q43 44 21 42Q13 41 12 34Z"/>
 <rect x="15" y="9" width="18" height="6" rx="2" fill="#ffca65"/>
 <path fill="#aa6838" d="M8 26Q25 29 40 26L41 32Q24 36 7 32Z"/>
 <path fill="#e4fdff" d="M24 22Q34 35 24 36Q14 35 24 22Z" stroke-width="1.7"/>
 <path d="M14 23L17 20" stroke="#eaffee" stroke-width="3"/>`,
 potato:`<path fill="#c18a48" d="M8 29Q10 19 22 19Q38 18 44 28Q46 40 32 42Q15 43 8 29Z"/>
 <path fill="#e1ae62" d="M6 33Q-1 23 11 12Q22 1 34 9Q43 17 29 26Q26 29 21 34Q11 40 6 33Z"/>
 <path fill="#f4c978" stroke="none" d="M7 29Q4 20 16 11Q30 3 35 15Q24 13 19 24Q12 33 7 29"/>
 <path d="M15 21L17 20M28 14L29 15M13 31L14 31M24 24L25 23M34 34H35M38 29L39 29" stroke="#8a5226" stroke-width="3"/>
 <path d="M12 16L18 12" stroke="#ffe9ae" stroke-width="3"/>`,
 carrot:`<path fill="#84b735" d="M26 18Q18 5 27 4Q31 4 31 12Q36 0 41 6Q45 11 36 15Q46 13 44 20Q41 26 29 22Z"/>
 <path d="M30 19L38 10" stroke-width="1.7"/>
 <path fill="#f88225" d="M5 41Q9 24 19 14Q25 9 33 18Q39 25 33 29Q20 39 8 44Q5 45 5 41Z"/>
 <path fill="#ffb334" stroke="none" d="M8 39Q20 9 28 17Q24 21 22 25Z"/>
 <path d="M15 20L20 23M25 29L29 31M11 30L15 32" stroke="#a94716" stroke-width="1.8"/>
 <path d="M20 17L23 16" stroke="#ffefb0" stroke-width="3"/>`,
 tin:`<path fill="#92ada8" d="M8 11H40V37C40 45 8 45 8 37Z"/>
 <path fill="#f6cd73" d="M8 16Q23 21 40 16V32Q24 38 8 32Z"/>
 <path fill="#d76135" d="M20 30Q15 26 21 22Q28 18 31 24Q33 29 27 28Q24 28 24 30Q22 32 20 30Z" stroke-width="1.8"/>
 <ellipse cx="24" cy="11" rx="16.5" ry="6.4" fill="#d4e2d3"/>
 <path d="M14 11Q21 6 34 10M24 12L29 12M12 37L16 38" stroke-width="2" fill="none" stroke="#607571"/>`,
 wood:`<path fill="#ac6330" d="M5 25L21 8Q27 3 34 10L42 21Q46 25 39 31L26 43L7 36Z"/>
 <path fill="#cd8038" d="M23 27L36 14L26 5L12 19Z"/>
 <path d="M8 30L21 17M21 39L38 22M12 21L25 8" stroke="#733d20" fill="none"/>
 <path d="M17 13L28 21L35 34L31 38L24 25L13 17Z" fill="#f6c366"/>
 <g fill="#f8c97c"><circle cx="11" cy="31" r="7.3"/><circle cx="25" cy="36" r="7.3"/><circle cx="20" cy="22" r="7.3"/></g>
 <path d="M9 33Q6 28 13 30M23 38Q21 34 26 34M18 24Q16 20 21 20" stroke="#bc7739" fill="none" stroke-width="2"/>`,
 bandage:`<path fill="#e7d2a4" d="M19 22Q26 38 43 27V39Q30 47 17 38Z"/>
 <path fill="#fff5d8" d="M5 15H32V33Q31 40 18 40Q5 40 5 32Z"/>
 <path d="M8 29Q18 32 29 28M36 32V38" stroke="#cfad75" fill="none" stroke-width="2"/>
 <ellipse cx="18.5" cy="15" rx="13.5" ry="8.5" fill="#fffbee"/><ellipse cx="18.5" cy="15" rx="6.6" ry="3.7" fill="#be8752"/>
 <path d="M18 26V35M14 30.5H22" stroke="#d64c32" stroke-width="4" stroke-linecap="butt"/>`,
 herb:`<path fill="#669e39" d="M21 38Q0 31 5 14Q24 15 21 38Z"/>
 <path fill="#9dbc35" d="M21 35Q20 19 43 17Q47 34 21 35Z"/>
 <path fill="#8ecd51" d="M23 28Q10 14 25 3Q38 14 23 28Z"/>
 <path d="M19 44L23 28L25 13M21 36L11 22M22 34L37 23" fill="none" stroke="#46612c"/>
 <path d="M20 16L22 11M30 24L34 22M10 18L13 20" stroke="#eaff9d" stroke-width="2.6"/>`,
 roast:`<path fill="#bb682b" d="M6 31C3 17 15 12 28 12Q43 12 44 25Q43 41 22 41Q9 41 6 31Z"/>
 <path fill="#ffc24c" d="M6 26L16 14L22 16L30 11L38 15L43 24L35 22L29 28L20 25L13 30Z"/>
 <path fill="#fff19c" d="M16 17L22 11L32 14L31 20L24 24L16 22Z" stroke-width="1.8"/>
 <path d="M13 34L16 35M34 31L36 29" stroke="#874427"/>
 <path d="M12 13Q8 9 13 5M34 9Q31 6 35 3" stroke="#be7540" fill="none"/>`,
 soup:`<path d="M14 13Q9 10 14 5M23 12Q18 7 23 3M30 13Q26 10 31 6" stroke="#ae693a" fill="none"/>
 <path d="M30 23L40 7Q42 4 44 8L35 25" fill="#e8a152"/>
 <path fill="#79a9a3" d="M4 23H44Q41 40 31 40L30 43H18L17 40Q7 39 4 23Z"/>
 <path d="M9 30Q15 37 22 37" stroke="#c5e8d3" stroke-width="3" fill="none"/>
 <ellipse cx="24" cy="23" rx="20" ry="7.5" fill="#fff6cf"/>
 <ellipse cx="24" cy="23.5" rx="16.5" ry="4.7" fill="#f9ac21" stroke="none"/>
 <path d="M13 23L18 21M25 24L30 22" stroke="#749038" stroke-width="3.6"/><path d="M19 25L22 24M33 24H35" stroke="#df5424" stroke-width="3"/>`,
 stew:`<path d="M15 12Q11 8 16 5M25 11Q20 6 25 3M34 12Q29 9 34 6" stroke="#a76637" fill="none"/>
 <path d="M8 23Q1 19 3 26Q4 30 10 29M40 23Q47 19 45 26Q44 30 38 29" fill="none"/>
 <path fill="#ce5f31" d="M7 20H41L39 36Q36 43 24 43Q12 43 9 36Z"/>
 <ellipse cx="24" cy="21" rx="17.6" ry="7.6" fill="#ffc46c"/>
 <ellipse cx="24" cy="21" rx="14" ry="5" fill="#9f4323" stroke="none"/>
 <path d="M14 21L17 20M26 18L28 19M31 23L34 22M20 23L23 22" stroke="#ffbc61" stroke-width="3.4"/>
 <path d="M13 31L15 35L19 37" stroke="#ffa76e" fill="none" stroke-width="3"/>`,
 tea:`<path d="M14 14Q10 10 16 5M24 13Q19 8 25 4" stroke="#bb7c4b" fill="none"/>
 <path fill="#fff2c9" d="M31 19Q45 14 45 25Q45 36 30 36L31 31Q41 31 40 25Q39 22 32 24Z"/>
 <path fill="#f9da9c" d="M5 20H36L34 37Q31 43 20 43Q10 43 7 37Z"/>
 <ellipse cx="20.5" cy="20" rx="15.5" ry="6.1" fill="#fff1c3"/><ellipse cx="20.5" cy="20.8" rx="12" ry="3.6" stroke="none" fill="#ac3656"/>
 <path d="M5 25Q19 31 36 25" stroke="#529094" stroke-width="3.5" fill="none"/>
 <path d="M11 30L12 35" stroke="#fff8ca" stroke-width="3"/>
 <path d="M23 33Q28 30 29 34Q29 37 23 39Q17 37 17 34Q18 30 23 33Z" fill="#d45a42" stroke="none"/>`,
 fire:`<path d="M24 3Q37 10 34 22Q39 19 39 15C50 38 33 45 23 44Q3 42 8 20Q11 24 14 24Q11 16 20 10Q19 15 22 17Q26 10 24 3Z" fill="#f0692c"/>
 <path d="M22 42Q10 39 15 28L20 31Q19 25 27 17Q26 25 32 28L35 25Q39 39 26 42Z" fill="#ffbe21" stroke="none"/>
 <path d="M25 41Q17 37 25 29Q34 39 25 41" fill="#fff6ac" stroke="none"/>`,
 bed:`<path d="M4 12Q4 7 9 10L11 24H42L44 39H39L38 34H10L9 39H4Z" fill="#b9763d"/>
 <path d="M10 22Q11 11 22 17L25 24H11Z" fill="#fff4d5"/>
 <path d="M7 23H43V31H7Z" fill="#f9d992"/>
 <path d="M20 20Q22 15 29 17H39Q43 17 43 24V31H20Z" fill="#649d9b"/>
 <path d="M24 20V30M29 21L37 21" stroke="#bfddd0" stroke-width="2.8"/>`,
 chest:`<path d="M5 17Q5 8 15 8H34Q43 8 43 17V39Q43 41 40 41H8Q5 41 5 38Z" fill="#ba6d32"/>
 <path d="M8 16Q8 11 16 11H35Q40 11 40 16Z" stroke="none" fill="#e99d47"/>
 <path d="M12 9H17V40H12ZM31 9H36V40H31Z" fill="#ffcb62" stroke-width="1.8"/>
 <path d="M5 23H43M7 33H11M37 33H42"/>
 <rect x="18" y="18" width="12" height="13" rx="3" fill="#ffcf69"/><path d="M24 23V26" stroke-width="3.3"/>`,
 bag:`<path d="M15 11Q15 2 24 3Q33 2 33 11H28Q28 6 24 7Q20 6 20 11Z" fill="#a65f31"/>
 <rect x="4" y="22" width="40" height="18" rx="5" fill="#a86532"/>
 <rect x="8" y="11" width="32" height="33" rx="7" fill="#ec9b37"/>
 <rect x="6" y="10" width="36" height="12" rx="5" fill="#ffda90"/>
 <path d="M14 10H19V26H14ZM29 10H34V26H29Z" fill="#c57b36" stroke-width="1.8"/>
 <path d="M15 30H33V38H15Z" fill="#ffd370" stroke-width="1.8"/>
 <path d="M17 33H31" stroke="#fff2b8"/>`,
 house:`<path d="M7 22L24 8L41 22V42H7Z" fill="#f9dfa5"/>
 <path d="M31 15V5H38V19Z" fill="#af6634"/>
 <path d="M3 22L24 4L45 22L41 27L24 13L7 27Z" fill="#da5d33"/>
 <path d="M9 20L24 8" stroke="#ffa664" stroke-width="2.5"/>
 <path d="M12 42V32Q17 24 22 32V42Z" fill="#a86132"/><path d="M28 27H36V35H28Z" fill="#7fbbbd"/>
 <path d="M4 42H44"/>`,
 clock:`<path d="M24 3V7M24 41V45M3 24H7M41 24H45M9 9L12 12M36 36L39 39M9 39L12 36M36 12L39 9" stroke-width="3.3"/>
 <circle cx="24" cy="24" r="14" fill="#ffbc3a"/><circle cx="24" cy="24" r="11" fill="#ffe483" stroke="none"/>
 <path d="M24 16V24L30 28" fill="none" stroke-width="3"/><circle cx="24" cy="24" r="1.3" fill="#814121"/>`,
 exit:`<path d="M28 16V8H6V40H28V33" fill="#efc27c" stroke-width="3"/>
 <path d="M6 8L21 4V44L6 40Z" fill="#bb7742"/><path d="M16 23V26" stroke="#ffdf8c" stroke-width="3.5"/>
 <path d="M25 20H34V14L45 24L34 34V28H25Z" fill="#8db34c"/>`,
 heart:`<path d="M24 42Q3 30 3 17C3 5 18 2 24 13C32 2 45 6 45 17Q45 29 24 42Z" fill="#ea5440"/>
 <path d="M12 30Q30 38 42 16Q43 26 24 39Z" stroke="none" fill="#b8332a"/>
 <path d="M9 18Q9 12 15 12" stroke="#ffdfba" stroke-width="4" fill="none"/>`,
 health:`<path d="M16 5H32V16H43V32H32V43H16V32H5V16H16Z" fill="#7baa49"/>
 <path d="M19 8H29V19H40V24H8V19H19Z" stroke="none" fill="#a7cf5a"/>
 <path d="M21 16V10H26M10 21H15" stroke="#edf7a8" stroke-width="3" fill="none"/>`,
 energy:`<path d="M24 3H39L28 19H41L15 45L20 28H8Z" fill="#ffd34c"/>
 <path d="M12 25L26 6H33L23 16L19 25Z" fill="#fff2a2" stroke="none"/><path d="M24 27L34 22L20 37Z" fill="#ec922a" stroke="none"/>`
};
function itemIcon(id){
 const shape=Object.prototype.hasOwnProperty.call(fieldIllustrations,id)?fieldIllustrations[id]:fieldIllustrations.bag;
 return '<svg class="itemArt" viewBox="0 0 48 48" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g stroke="#55331e" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" fill="#f4cf87">'+shape+'</g></svg>';
}
