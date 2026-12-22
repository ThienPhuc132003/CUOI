const endpoint='https://script.google.com/macros/s/AKfycbwUtQ7kLQ6AZJtR9hl8MUh8bqC6bD19uGl4-BuHfWFVA9UskHCcEdOM9OhiX-laz2T0/exec';
const preview=new URLSearchParams(location.search).get('rsvp')==='preview';
const dialog=document.querySelector('#rsvp');
const form=dialog.querySelector('form');
const fields=form.elements;
const respond=document.querySelector('#respond');
const message=dialog.querySelector('#response');
const done=dialog.querySelector('.done');
const submit=form.querySelector('[type=submit]');
const guest=new URLSearchParams(location.hash.slice(1)).get('moi');

if(guest) fields.namedItem('name').value=guest.trim().slice(0,70);
respond.hidden=!(endpoint||preview);
respond.onclick=()=>dialog.showModal();
dialog.querySelector('.close').onclick=done.onclick=()=>dialog.close();
form.onchange=()=>{
  const attending=fields.answer.value==='yes';
  dialog.querySelector('#party').hidden=!attending;
  fields.count.disabled=!attending;
};
if(preview){
  dialog.querySelector('#demo').hidden=false;
  submit.textContent='Xem thử hồi đáp';
}

const responses={
  invited:'Cảm ơn bạn đã nhận lời!\nChúng mình đã gửi lời mời qua Google Calendar. Bạn nhớ kiểm tra email và chọn Có để giữ lịch nhé.',
  declined:'Cảm ơn bạn đã báo cho chúng mình.\nHẹn gặp bạn vào một dịp gần nhất!',
  pending:'Chúng mình đã nhận phản hồi. Lời mời lịch đang chờ gửi, bạn không cần đăng ký lại.',
  duplicate:'Email này đã có phản hồi. Nếu cần thay đổi, bạn nhắn trực tiếp cho Nhi hoặc Phúc nhé.',
  busy:'Hệ thống đang bận. Bạn thử lại sau hoặc nhắn trực tiếp cho Nhi và Phúc nhé.',
  invalid:'Bạn kiểm tra lại tên, email và số người giúp chúng mình nhé.'
};

form.onsubmit=async e=>{
  e.preventDefault();
  const group=form.querySelector('fieldset');
  if(group.disabled) return;
  const body=new URLSearchParams(new FormData(form));
  group.disabled=true;
  message.textContent='Đang gửi hồi đáp…';
  try{
    let status;
    if(preview){
      status=fields.answer.value==='yes'?'invited':'declined';
    }else{
      const result=await fetch(endpoint,{method:'POST',body,credentials:'omit',
        referrerPolicy:'no-referrer',signal:AbortSignal.timeout(30000)});
      if(!result.ok) throw Error();
      status=(await result.json()).status;
    }
    if(!Object.hasOwn(responses,status)) throw Error();
    message.textContent=responses[status];
    if(preview){
      if(status==='invited') message.textContent='Cảm ơn bạn đã nhận lời!\nKhi mở đăng ký chính thức, bạn sẽ nhận được lời mời qua Google Calendar.';
      done.textContent='Thử lại';
      done.onclick=()=>{
        message.textContent='';
        done.hidden=true;
        form.hidden=false;
      };
    }
    form.hidden=!['busy','invalid'].includes(status);
    done.hidden=!form.hidden;
  }catch{
    message.textContent='Chưa xác minh được phản hồi. Bạn thử lại với cùng email hoặc nhắn trực tiếp cho Nhi và Phúc nhé.';
  }finally{
    group.disabled=false;
    if(dialog.open) message.focus();
  }
};
