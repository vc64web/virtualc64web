const default_app_title="c64 - start screen";
let global_apptitle=default_app_title;
let call_param_openROMS=false;
let call_param_roms_zip_url=null;
let call_param_2ndSID=null;
let call_param_navbar=null;
let call_param_wide=null;
let call_param_border=null;
let call_param_touch=null;
let call_param_dark=null;
let call_param_buttons=[];
let call_param_dialog_on_missing_roms=null;
let call_param_dialog_on_disk=null;
let call_param_SID=null;

const AudioContext = window.AudioContext || window.webkitAudioContext;
let audioContext = new AudioContext();
let audio_connected=false;
let current_audio_device='mono audio';

let v_joystick=null;
let v_fire=null;
let fixed_touch_joystick_base=false;
let stationaryBase = false;
let left_handed = false;

let load_sound = async function(url){
    let response = await fetch(url);
    let buffer = await response.arrayBuffer();
    let audio_buffer= await audioContext.decodeAudioData(buffer);
    return audio_buffer;
} 
let parallel_playing=0;
let keyboard_sound_volume=0.04;
let key_haptic_feedback=false;
let play_sound = function(audio_buffer, sound_volume=0.6){
        if(audio_buffer== null)
        {                 
            load_all_sounds();
            return;
        }
        if(parallel_playing>2 && audio_buffer==audio_df_step)
        {//not more than 3 stepper sounds at the same time
            return;
        }
        const source = audioContext.createBufferSource();
        source.buffer = audio_buffer;

        let gain_node = audioContext.createGain();
        gain_node.gain.value = sound_volume; 
        gain_node.connect(audioContext.destination);

        source.addEventListener('ended', () => {
            parallel_playing--;
        });
        source.connect(gain_node);
        source.start();
        parallel_playing++;
}   

let audio_df_insert=null;
let audio_df_eject=null;
let audio_df_step=null;
let audio_hd_step=null;
let audio_key_standard=null;
let audio_key_backspace=null;
let audio_key_space=null;

async function load_all_sounds()
{
    if(audio_df_insert==null)
        audio_df_insert=await load_sound('sounds/insert.mp3');
    if(audio_df_eject==null)
        audio_df_eject=await load_sound('sounds/eject.mp3');
    if(audio_df_step == null)
        audio_df_step=await load_sound('sounds/step.mp3');
    if(audio_key_standard == null)   
        audio_key_standard=await load_sound('sounds/key_standard.mp3');
    if(audio_key_backspace == null)   
        audio_key_backspace=await load_sound('sounds/key_backspace.mp3');
    if(audio_key_space == null)   
        audio_key_space=await load_sound('sounds/key_space.mp3');

}
load_all_sounds();

add_click=function(element, handler) {
    window.app = window.app || {};
    Object.defineProperty(window.app, element+"_click", {
        configurable: true,
        enumerable: true,
        writable: true,
        value: handler
    });

    let btn =document.getElementById(element)
    let animating = false;
    btn.addEventListener('animationend', () => {
        btn.classList.remove('pop');
        animating = false;
    });
    btn.addEventListener("pointerup",
     function () {
        if (!animating) {
          animating = true;
          // void btn.offsetWidth; 
            btn.classList.add("pop");
        };
        handler();
    }); 
}



let floppy_has_disk=false;
let floppy_step_count=0;

const load_script= (url) => {
    return new Promise(resolve =>
    {
        let script = document.createElement("script")
        script.type = "text/javascript";
        script.onload = resolve;
        script.src = url;
        document.getElementsByTagName("head")[0].appendChild(script);
    });
}

function ToBase64(u8) 
{
    return btoa(String.fromCharCode.apply(null, u8));
}

function FromBase64(str) {
    return atob(str).split('').map(function (c) { return c.charCodeAt(0); });
}

function html_encode(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/'/g, '&#39;').replace(/"/g, '&#34;');
}


function get_parameter_link()
{
    let parameter_link=null;
    let param_pos = window.location.href.indexOf('#');
    let param_part = decodeURIComponent(window.location.href.substring(param_pos));
    if( param_pos >= 0 && param_part.startsWith("#{") &&
    param_part.endsWith("}"))
    {//json notation 
        /*
        #{"url":"http://csdb.dk/getinternalfile.php/205771/CopperBooze.prg","buttons": [{"title":"hello","key":"h","script": "alert('d2hpbGUobm90X3N0b3BwZWQodGhpc19pZCkpIHthd2FpdCBhY3Rpb24oIkE9Pjk5OW1zIik7fQ');"}] }
        #{"buttons":[{"position":"top:10vh;left:90vw","title":"hello","key":"h","run":true,"script":"d2hpbGUobm90X3N0b3BwZWQodGhpc19pZCkpIHthd2FpdCBhY3Rpb24oIkE9Pjk5OW1zIik7fQ=="}]}
        */
        call_obj = JSON.parse(param_part.substring(1), (key, value) => {            
            console.log(key); 
            if(key=='script_base64')
            {//base64decode
                return atob(value);
            }
            return value;
        });
        parameter_link = call_obj.url;
        
        call_param_openROMS=call_obj.openROMS === undefined ? null : call_obj.openROMS;
        call_param_roms_zip_url=call_obj.roms_zip_url === undefined ? null : call_obj.roms_zip_url;
        call_param_dialog_on_missing_roms = call_obj.dialog_on_missing_roms === undefined ? null : call_obj.dialog_on_missing_roms;
        call_param_dialog_on_disk = call_obj.dialog_on_disk === undefined ? null : call_obj.dialog_on_disk;
        call_param_2ndSID = call_obj._2ndSID === undefined ? null : "enabled at $"+call_obj._2ndSID;
        call_param_SID = call_obj.SID === undefined ? null : call_obj.SID;
        call_param_navbar = call_obj.navbar === undefined ? null : call_obj.navbar==false ? "hidden": null;
        call_param_wide=call_obj.wide === undefined ? null : call_obj.wide;
        call_param_border=call_obj.border === undefined ? null : call_obj.border;
        call_param_touch=call_obj.touch === undefined ? null : call_obj.touch;
        call_param_dark=call_obj.dark === undefined ? null : call_obj.dark;
        if(call_obj.touch)
        {
            call_param_touch=true;
            register_v_joystick();   
        }
        if(call_obj.port1)
        {
            port1=call_param_touch != true ? "keys":"touch";          
            port2="none";
            $('#port1').val(port1);
            $('#port2').val(port2);
        }
        if(call_obj.port2)
        {
            port1="none";
            port2=call_param_touch != true ? "keys":"touch";
            $('#port1').val(port1);       
            $('#port2').val(port2);
        }
        
        
        if(call_obj.buttons !== undefined && call_param_buttons.length==0)
        {
            for(let b of call_obj.buttons)
            {
                if(b.position === undefined)
                {
                    b.position = "top:50vh;left:50vw";
                }
                if(b.script_base64 !== undefined){
                    b.script=b.script_base64;
                }
                if(b.lang === undefined)
                {
                    b.lang = "javascript";
                }
                b.transient = true;
                b.app_scope = true;
                b.id = 1000+call_param_buttons.length;
                if(b.key === undefined) b.key='';
                if(b.title === undefined) b.title='';
                call_param_buttons.push( b );
            }
        }
    }
    else
    {
        //hash style notation
        var call_url = window.location.href.split('#');
        if(call_url.length>1)
        {//there are # inside the URL
            //process settings 
            for(var i=1; i<call_url.length;i++)
            {//in case there was a # inside the parameter link ... rebuild that
                var token = call_url[i]; 
                
                if(parameter_link != null)
                {
                    parameter_link+="#"+token;
                }
                else if(token.startsWith("http"))
                {
                    parameter_link=token;
                }
                else
                { // it must be a setting
                    if(token.match(/^roms_zip_url=./i))
                    {
                        call_param_roms_zip_url=token.replace(/^roms_zip_url=/i,"");
                    }
                    else if(token.match(/openROMS=(true|mega65)$/i))
                    {
                        call_param_openROMS=true;
                    }
                    else if(token.match(/openROMS=pascual$/i))
                    {
                        call_param_openROMS="pascual";
                    }
                    else if(token.match(/2ndSID=.*/i))
                    {
                        var sid_addr=token.replace(/2ndSID=/i,"");
                        //for example #2ndSID=d420#http...
                        call_param_2ndSID = "enabled at $"+sid_addr; 
                    }
                    else if(token.match(/SID=.*/i))
                    {
                        var sid_addr=token.replace(/SID=/i,"");
                        call_param_SID = sid_addr; 
                    }
                    else if(token.match(/touch=true/i))
                    {
                        call_param_touch=true;
                        register_v_joystick();
                    }
                    else if(token.match(/port1=true/i))
                    {
                        port1=call_param_touch != true ? "keys":"touch";          
                        port2="none";     
                        $('#port1').val(port1);
                        $('#port2').val(port2);
                    }
                    else if(token.match(/port2=true/i))
                    {
                        port1="none";
                        port2=call_param_touch != true ? "keys":"touch";
                        $('#port1').val(port1);       
                        $('#port2').val(port2);
                    }
                    else if(token.match(/navbar=hidden/i))
                    {
                        call_param_navbar='hidden';
                    }
                    else if(token.match(/wide=(true|false)/i))
                    {
                        call_param_wide=token.match(/.*(true|false)/i)[1].toLowerCase() == 'true';
                    }
                    else if(token.match(/border=(true|false)/i))
                    {
                        call_param_border=token.match(/.*(true|false)/i)[1].toLowerCase() == 'true';
                    }
                    else if(token.match(/border=([01]([.][0-9]*)?)/i))
                    {//border=0.3
                        call_param_border=token.match(/border=([01]([.][0-9]*)?)/i)[1];
                    }
                    else if(token.match(/dark=(true|false)/i))
                    {
                        call_param_dark=token.match(/.*(true|false)/i)[1].toLowerCase() == 'true';
                    }
                    else if(token.match(/dialog_on_missing_roms=(true|false)/i))
                    {
                        call_param_dialog_on_missing_roms=token.match(/.*(true|false)/i)[1].toLowerCase() == 'true';
                    }
                    else if(token.match(/dialog_on_disk=(true|false)/i))
                    {
                        call_param_dialog_on_disk=token.match(/.*(true|false)/i)[1].toLowerCase() == 'true';
                    }
                }
            }
        }
    }
    return parameter_link;
}


var parameter_link__already_checked=false;

function load_parameter_link()
{
    if($('#modal_roms').is(":visible"))
    {
        return;
    }

    if(parameter_link__already_checked)
      return;
    
    parameter_link__already_checked=true;
    var parameter_link = get_parameter_link();
    if(parameter_link != null)
    {
        setTimeout(() => {
            get_data_collector("csdb").run_link("call_parameter", 0,parameter_link);            
        }, 200);
    }
}


var wasm_first_run=null;
var required_roms_loaded =false;

var last_drive_event=0;
var msg_callback_stack = []
function fire_on_message( msg, callback_fn)
{
    var handler = new Object();
    handler.message = msg;
    handler.callback_fn = callback_fn;
    msg_callback_stack.push(handler); 
}

function wait_on_message(msg)
{
    return new Promise(resolve => fire_on_message(msg, resolve));
}

function check_ready_to_fire(msg)
{
    var execute_stack = [];
    var new_stack = [];
    while(msg_callback_stack.length>0)
    {
        var next = msg_callback_stack.pop();
        if(next.message==msg)
        {
            execute_stack.push(next.callback_fn);
        }
        else
        {
            new_stack.push(next);
        }
    }
    msg_callback_stack= new_stack;

    for(callback_fn of execute_stack)
    {
        callback_fn();
    }
}

async function disk_loading_finished()
{//await disk_loading_finished() before typing 'run'
    if(JSON.parse(wasm_rom_info()).drive_rom.startsWith("Patched"))
    {
        last_drive_event=wasm_get_cpu_cycles();
        while (wasm_get_cpu_cycles() < last_drive_event + 982000*1.6)
        {
            console.log("wait for disk_loading_finished: "+ wasm_get_cpu_cycles()+" "+last_drive_event);       
            await sleep(100);  
        }   
    }
    else
    {
        await wait_on_message("MSG_SER_BUSY");
        await wait_on_message("MSG_SER_IDLE");
        await wait_on_message("MSG_SER_BUSY");
        await wait_on_message("MSG_SER_IDLE");
    }
    console.log("detected disk_loading_finished: "+wasm_get_cpu_cycles()+" "+last_drive_event);
}   


function message_handler(msg, data1, data2)
{   
    queueMicrotask(()=>{
        message_handler_queue_worker( msg, data1, data2 )
    });
}
function message_handler_queue_worker(msg, data1, data2)
{
    //UTF8ToString(cores_msg);
    if(msg == "MSG_READY_TO_RUN")
    {
        //start it async
        setTimeout(function() { try{wasm_first_run=Date.now(); wasm_run();}catch(e){}},10);
        setTimeout(function() { 
            try{
                load_parameter_link();
                if(call_param_2ndSID!=null)
                {
                    set_2nd_sid(call_param_2ndSID);
                }
                if(call_param_SID!=null)
                {
                    set_sid_model(call_param_SID);
                }
                if(call_param_navbar=='hidden')
                {
                    setTimeout(function(){
                    app.button_show_menu_click();
                    },500);
                }
                if(call_param_wide != null)
                {
                    use_wide_screen = call_param_wide;
                    scaleVMCanvas();
                    wide_screen_switch.prop('checked', use_wide_screen);
                }
                if(call_param_border != null)
                {
                    use_borderless = 1-call_param_border;
                    wasm_set_borderless(use_borderless);
                    borderless_switch.prop('checked', use_borderless);
                }

            }catch(e){}},
        150);
    }
    else if(msg == "MSG_ROM_MISSING")
    {        
        //try to load roms from local storage
        setTimeout(async function() {
            if(await load_roms(true) == false)
            {
                get_parameter_link(); //just make sure the parameters are set
                if(call_param_roms_zip_url != null && await install_roms_from_zip_url(call_param_roms_zip_url))
                {
                    return;
                }
                if(call_param_openROMS)
                {
                    await fetchOpenROMS(open_roms_choice());
                }
                else if(call_param_dialog_on_missing_roms != false)
                {
                    $('#modal_roms').modal();
                }
            }
        },0);
 
    }
    else if(msg == "MSG_RUN")
    {
        required_roms_loaded=true;
        emulator_currently_runs=true;
        document.body.setAttribute('warpstate',Module._wasm_is_warping());
    }
    else if(msg == "MSG_PAUSE")
    {
        emulator_currently_runs=false;
        document.body.setAttribute('warpstate', 0);
    }
    else if(msg === "MSG_WARP")
    {
        let is_warping = Module._wasm_is_warping();
        document.body.setAttribute('warpstate', is_warping);
        window.parent.postMessage({ msg: 'render_run_state', value: is_running(), is_warping:  is_warping },"*");
    }
    else if(msg == "MSG_RSH_UPDATE")
    {
        if(typeof update_retro_shell === 'function') update_retro_shell();
    }
    else if(msg == "MSG_RSH_DEBUGGER")
    {
        // data1: 0 = commander console, 1 = debugger console
        retro_shell_console_mode = data1 ? 'debugger' : 'commander';
        if(typeof update_retro_shell === 'function') update_retro_shell();
    }
    else if(msg == "MSG_RSH_CLOSE")
    {
        $('#modal_retro_shell').modal('hide');
    }
    else if(msg == "MSG_DISK_INSERT")
    {
        play_sound(audio_df_insert, drive_loudness);
        floppy_has_disk=true; 
    }
    else if(msg == "MSG_DISK_EJECT")
    {
        $("#drop_zone").html(`file slot`);
        play_sound(audio_df_eject); 
    }
    else if(msg == "MSG_SNAPSHOT_RESTORED")
    {
        $("#drop_zone").html(`snapshot`);
    }
    else if(msg == "MSG_SER_IDLE" || 
            msg == "MSG_SER_BUSY" || 
            msg.startsWith("MSG_DRIVE_")
        )
    {
        if(msg == "MSG_DRIVE_STEP")
        {
            floppy_step_count++;
            if(floppy_has_disk||floppy_step_count>1)
            { 
                play_sound(audio_df_step, drive_loudness);
               $("#drop_zone").html(`drv${8+data1} ${data2.toString().padStart(2, '0')}`);
            }
        }    
        
        try { last_drive_event = wasm_get_cpu_cycles(); } catch {};
        check_ready_to_fire(msg);
    }
    else if(msg == "MSG_RS232")
    {
        //rs232_message.push(data);
        rs232_message += String.fromCharCode(data1);
    }
    else if(msg =="MSG_PAL" || msg =="MSG_NTSC")
    {
//        wasm_get_config= Module.cwrap('wasm_get_config', 'number', ['string']);
        let vic = wasm_get_config("OPT_VIC_REVISION");
        let vic_rev=["PAL 50Hz 6569","PAL 50Hz 6569 R3","PAL 50Hz 8565","NTSC 60Hz 6567 R56A","NTSC 60Hz 6567","NTSC 60Hz 8562"];
        if(0 <= vic && vic<vic_rev.length) $("#button_vic_rev").text("vicII rev "+ vic_rev[vic]);
    }
    else if(msg == "MSG_CPU_JAMMED")
    {
        //alert("The 6502 CPU has got jammed, e.g. because it executed an illegal opcode. The emulator will now do a hard reset.");   
        Module._wasm_hard_reset();
        //the core has halted the emulator, restart it (the UI still shows it as running)
        if(!is_running())
        {
            app.button_run_click();
        }
        else
        {
            try{wasm_run();} catch(e) {}
        }
    }
}
rs232_message = "";
//rs232_message=[];

//romset requested by the openROMS call parameter (true or "mega65" => MEGA65 Open ROMs, "pascual" => Pascual's ROMs)
function open_roms_choice(){
    return String(call_param_openROMS).toLowerCase()=="pascual" ? "pascual":"mega65";
}

async function fetchOpenROMS(romset='mega65'){
    let rom_urls = romset=='pascual' ?
    [
        "https://raw.githubusercontent.com/Pascual-Candel-Palazon/Pascuals-BASIC/main/bin/basic_c64.bin",
        "https://raw.githubusercontent.com/Pascual-Candel-Palazon/Pascuals-BASIC/main/bin/kernal_c64.bin",
        "https://raw.githubusercontent.com/Pascual-Candel-Palazon/Pascuals-BASIC/main/bin/chargen.bin",
        "https://raw.githubusercontent.com/Pascual-Candel-Palazon/Pascual_DOS-1541/main/dos.bin"
    ]:
    [
        "https://mega65.github.io/open-roms/bin/basic_generic.rom",
        "https://mega65.github.io/open-roms/bin/kernal_generic.rom",
//        "https://mega65.github.io/open-roms/bin/chargen_openroms.rom",
        "https://mega65.github.io/open-roms/bin/chargen_pxlfont_2.3.rom"
    ];

    //first download all roms ...
    let roms = await Promise.all(rom_urls.map(async url => {
        try{
            let response = await fetch(url);
            if(!response.ok) throw new Error(response.status);
            return { name: url.split('/').pop(), bytes: new Uint8Array(await response.arrayBuffer()) };
        } catch(e) {
            console.log("could not fetch system rom file "+url);
            return null;
        }
    }));

    //... then install them all at once, so that no emulated frame runs a mix of
    //old and new roms in between (which would jam the CPU)
    let installed=false;
    for(let rom of roms)
    {
        if(rom == null) continue;
        try{
            var romtype = wasm_loadfile(rom.name, rom.bytes, rom.bytes.byteLength);
            if(romtype != "")
            {
                let rom_id = (romset=='pascual' ? "Pascual " : "MEGA65 ") + rom.name;
                await save_rom(rom_id, romtype, rom.bytes);
                save_setting(romtype, rom_id);
                installed=true;
            }
        } catch {
            console.log ("could not install system rom file "+rom.name);
        }
    }

    if(installed)
    {
        //the CPU still executes code of the old roms, restart it with the new ones
        if(required_roms_loaded)
        {
            Module._wasm_hard_reset();
        }
        load_roms(false);
    }
}

async function install_roms_from_zip(zip_name, zip_bytes)
{
    const rom_types = ['basic_rom', 'kernal_rom', 'char_rom', 'vc1541_rom'];
    const rom_titles = {
        basic_rom: 'Basic-ROM',
        kernal_rom: 'Kernal-ROM',
        char_rom: 'Char-ROM',
        vc1541_rom: '1541-ROM'
    };
    const found_roms = new Map();
    const previous_roms = new Map(rom_types.map(type => [type, local_storage_get(type)]));
    const zip = new JSZip();
    let installation_started = false;

    try{
        const archive = await zip.loadAsync(zip_bytes);
        for(const entry of Object.values(archive.files))
        {
            if(entry.dir || entry.name.startsWith('__MACOSX') ||
                !entry.name.match(/[.](rom|bin)$/i))
            {
                continue;
            }

            const bytes = await entry.async('uint8array');
            const rom_type = wasm_rom_classify(bytes).type;
            if(rom_types.includes(rom_type))
            {
                found_roms.set(rom_type, {
                    id: `${zip_name}!/${entry.name.split('/').pop()}`,
                    filename: entry.name,
                    bytes: bytes
                });
            }
        }

        if(found_roms.size == 0)
        {
            alert('The ZIP file contains no recognizable system ROMs.');
            return;
        }

        for(const [rom_type, rom] of found_roms)
        {
            await save_rom(rom.id, rom_type, rom.bytes);
        }
        installation_started = true;
        for(const [rom_type, rom] of found_roms)
        {
            if(wasm_loadfile(rom.filename, rom.bytes, rom.bytes.byteLength) != rom_type)
            {
                throw new Error(`Could not install ${rom_titles[rom_type]}`);
            }
        }
        for(const [rom_type, rom] of found_roms)
        {
            save_setting(rom_type, rom.id);
        }

        await load_roms(false);
        if(required_roms_loaded)
        {
            Module._wasm_hard_reset();
        }
    } catch(error) {
        if(installation_started)
        {
            for(const [rom_type, rom_id] of previous_roms)
            {
                save_setting(rom_type, rom_id);
            }
            await load_roms(true);
            if(required_roms_loaded)
            {
                Module._wasm_hard_reset();
            }
        }
        console.error('Could not install system ROMs from ZIP archive', error);
        alert(`Could not load the ZIP file: ${error.message || error}`);
    }
}

//returns true when all required roms are there afterwards
async function install_roms_from_zip_url(url)
{
    try{
        const response = await fetch(url);
        if(!response.ok) throw new Error(response.status);
        await install_roms_from_zip(url.split('/').pop(), new Uint8Array(await response.arrayBuffer()));
    } catch(error) {
        console.error('Could not fetch system ROM ZIP file '+url, error);
        alert(`Could not load the ZIP file: ${error.message || error}`);
    }
    return ['basic_rom','kernal_rom','char_rom'].every(type => local_storage_get(type) != null);
}

function display_rom_id(rom_id)
{
    const separator = rom_id.indexOf('!/');
    if(separator < 0)
    {
        return rom_id;
    }
    return rom_id.slice(separator + 2).split('/').pop();
}


async function fill_available_roms(rom_type, select_id){
    let stored_roms = await list_rom_type_entries(rom_type);
    let selected_rom = local_storage_get(rom_type);
    let esc = v => $('<div>').text(v ?? '').html();
    let html_rom_list = `<option value="empty">empty</option>`;
    for(let rom of stored_roms)
    {
        html_rom_list += `<option value="${esc(rom.id)}"${selected_rom == rom.id ? " selected" : ""}>${esc(display_rom_id(rom.id))}</option>`;
    }
    $(`#${select_id}`).html(html_rom_list);

    document.getElementById(select_id).onchange = async function() {
        let selected = this.value;
        save_setting(rom_type, selected == "empty" ? null : selected);
        await load_roms(true);
        if(required_roms_loaded)
        {
            Module._wasm_hard_reset();
        }
    }
}


/**
* load_roms
  if we open ROM-Dialog then we could 
        A) show current roms in c64 instance,
        or
        B) saved roms in local storage ... 
    
        we choose A) because there is no method in the core for B) , 
 *
 * 
 * @param {*} install_to_core true when we should load roms from local storage into the core. 
 *
 * TODO: maybe split up functionality into load_roms() and refresh_rom_dialog() 
 */
async function load_roms(install_to_core){
    //one-time migration of roms stored as base64 in localStorage to IndexedDB
    //(the old entries are kept, so that older versions of vc64web still find them)
    if(local_storage_get('roms_migrated_to_db') == null)
    {
        let migrated = true;
        for(let rom_type of ['basic_rom','kernal_rom','char_rom','vc1541_rom'])
        {
            let old_key = rom_type+".bin";
            let old_data = local_storage_get(old_key);
            if(old_data != null)
            {
                try{
                    await save_rom(old_key, rom_type, Uint8Array.from(FromBase64(old_data)));
                    if(local_storage_get(rom_type) == null)
                    {
                        save_setting(rom_type, old_key);
                    }
                } catch(e){ console.error(e); migrated = false; }
            }
        }
        if(migrated)
        {
            save_setting('roms_migrated_to_db', true);
        }
    }

    var loadStoredItem= async function (rom_type){
        var item_name = local_storage_get(rom_type);
        if(item_name == null)
        {
            return null;
        }
        var stored_item = await load_rom(item_name);
        if(stored_item != null)
        {
            var restoredbytearray = stored_item.data;
            if(install_to_core)
            {
                romtype = wasm_loadfile(item_name, restoredbytearray, restoredbytearray.byteLength);
                if(!romtype.endsWith("rom"))
                {//in case the core thinks rom is not valid anymore delete it
                    delete_rom(item_name);
                    save_setting(rom_type, null);
                    return null;
                }
            }
            return restoredbytearray;
        }
        else
        {
            return null;
        }
    }

    var all_fine = true;
    try{
        var the_rom=await loadStoredItem('basic_rom');
        if (the_rom==null){
            all_fine=false;
            $("#rom_basic").attr("src", "img/rom_empty.png");
            $("#button_delete_basic").hide();
        }
        else
        {
            let basic_title =JSON.parse(wasm_rom_info()).basic;
            $("#rom_basic").attr("src",
            basic_title.startsWith("M.E.G.A") ? "img/rom_mega65.png":
            basic_title.startsWith("Pascual") ? "img/rom_patched.png":
            "img/rom.png");
        
            $("#button_delete_basic").show();
        }

        var the_rom=await loadStoredItem('kernal_rom');
        if (the_rom==null){
            all_fine=false;
            $("#rom_kernal").attr("src", "img/rom_empty.png");
            $("#button_delete_kernal").hide();
        }
        else
        {
            let kernal_title =JSON.parse(wasm_rom_info()).kernal; 
            $("#rom_kernal").attr("src", 
            kernal_title.startsWith("M.E.G.A") ? "img/rom_mega65.png":
            kernal_title.startsWith("Patched") ? "img/rom_patched.png":
            kernal_title.startsWith("Pascual") ? "img/rom_patched.png":
            "img/rom.png");
            $("#button_delete_kernal").show();
        }

        var the_rom=await loadStoredItem('char_rom');
        if (the_rom==null){
            all_fine=false;
            $("#rom_charset").attr("src", "img/rom_empty.png");
            $("#button_delete_char_rom").hide();
        }
        else
        {
            $("#rom_charset").attr("src", 
            //wasm_rom_classifier(the_rom, the_rom.byteLength).startsWith("M.E.G.A") ?
            JSON.parse(wasm_rom_info()).charset.startsWith("M.E.G.A") ?
            "img/rom_mega65.png":"img/rom.png");
            $("#button_delete_char_rom").show();
        }

        var the_rom=await loadStoredItem('vc1541_rom'); 
        if (the_rom==null){
            var param_link=get_parameter_link();
            if( 
                param_link != null &&
                param_link.match(/[.](d64|g64)$/i) != null 
            )
            {
                all_fine=false;
            }            
            $("#rom_disk_drive").attr("src", "img/rom_empty.png");
            $("#button_delete_disk_drive_rom").hide();
        }
        else
        {
            let drive_rom =JSON.parse(wasm_rom_info()).drive_rom; 
            $("#rom_disk_drive").attr("src", 
            drive_rom.startsWith("Patched") ? "img/rom_patched.png":
            drive_rom.startsWith("Pascual") ? "img/rom_patched.png":
            "img/rom.png");
            $("#button_delete_disk_drive_rom").show();
        }
    } catch(e){}

    await fill_available_roms('basic_rom', 'stored_basic_rom');
    await fill_available_roms('kernal_rom', 'stored_kernal_rom');
    await fill_available_roms('char_rom', 'stored_char_rom');
    await fill_available_roms('vc1541_rom', 'stored_vc1541_rom');
    return all_fine;
}

function dragover_handler(ev) {
    ev.preventDefault();
    ev.stopPropagation();
    ev.dataTransfer.dropEffect = 'copy';
}

async function drop_handler(ev) {
    ev.preventDefault();
    ev.stopPropagation();

    var dt = ev.dataTransfer;
 
    if( dt.items ) {
        for (item of dt.items) {
            if (item.kind == "file") 
            {
                var f = item.getAsFile();
                pushFile(f);
                break;
            }
            else if (item.kind == "string") 
            {
                var dropped_uri = dt.getData("text"); //dt.getData("text/uri-list");
                //e.g. dropped_uri=https://csdb.dk/release/download.php?id=244060"

/*   old way ...
                var dropped_html = dt.getData("text/html");
                //              e.g. dropped_html =
                //                "<meta http-equiv="Content-Type" content="text/html;charset=UTF-8">
                //                <a href="https://csdb.dk/release/download.php?id=244060">http://csdb.dk/getinternalfile.php/205910/joyride.prg</a>"
                var dropped_id_and_name = dropped_html.match(`id=([0-9]+)">(https?://csdb.dk/getinternalfile.php/.*?)</a>`); 
                if(dropped_id_and_name != null && dropped_id_and_name.length>1)
                {
                    var id = dropped_id_and_name[1];
                    var title_name = dropped_id_and_name[2].split("/");
                    title_name = title_name[title_name.length-1];
                    var parameter_link = dropped_id_and_name[2];
                    setTimeout(() => {
                        get_data_collector("csdb").run_link(title_name, id ,parameter_link);            
                    }, 200);
                }
*/
                if(dropped_uri.startsWith("https://csdb.dk/release/download.php?id="))
                {
                    setTimeout(() => {
                        get_data_collector("csdb").run_link("call_parameter", -1,dropped_uri);            
                    }, 150);
                }
                else if(dropped_uri.startsWith("https://csdb.dk/release/?id="))
                {
                    $('#snapshotModal').modal('show');                    

                    //current_browser_datasource
                    await switch_collector("csdb");
                    current_browser_datasource="csdb";

                    $('#search').val(dropped_uri);
                    document.getElementById('search_symbol').click();
                }
                else
                {
                    alert("Sorry only C64-Files, CSDb-release-links or CSDb-download-links are currently supported by vc64web ...");
                }
                break;
            }
        }
    }
    else {
        for (var i=0; i < dt.files.length; i++) {
            pushFile(dt.files[i]);
            break;
        }
    }
}

function handleFileInput(event) 
{
    var myForm = document.getElementById('theFileInput');
    var myfiles = myForm.elements['theFileDialog'].files;
    for (var i=0; i < myfiles.length; i++) {
        pushFile(myfiles[i]);
        break;
    }
    return false;
}


file_slot_file_name = null;
file_slot_file = null;
current_side = 0; // 0 = no side loaded, 1 = side1/sideA, 2 = side2/sideB, etc.
last_zip_archive_name = null;
last_zip_archive = null;
used_side_numbers = []; // Track which side numbers have been used with their filenames

// Function to scan all files and build used_side_numbers
function scan_files_for_sides(files) {
    used_side_numbers = []; // Reset the array
    
    // First pass: collect all d64 files
    const d64_files = [];
    Object.values(files).forEach(file => {
        if (!file.dir && !file.name.startsWith("__MACOSX") &&
            (
                file.name.toLowerCase().endsWith('.d64') ||
                file.name.toLowerCase().endsWith('.g64')
            )
        ) {
            d64_files.push(file.name);
        }
    });
    
    // Sort files alphabetically for consistent ordering
    d64_files.sort();
    
    // Assign sequential numbers starting from 1
    d64_files.forEach((filename, index) => {
        used_side_numbers.push({ 
            side: index + 1,  // Start from 1
            filename: filename 
        });
    });
    
    // Sort by side number for easier debugging
    used_side_numbers.sort((a, b) => a.side - b.side);
}

// Function to get the side number for a filename
function get_side_number(filename) {
    const entry = used_side_numbers.find(e => e.filename === filename);
    return entry ? entry.side : 0;
}

function pushFile(file) {
    var fileReader  = new FileReader();
    fileReader.onload  = function() {
        file_slot_file_name = file.name;
        file_slot_file = new Uint8Array(this.result);
        configure_file_dialog();
    }
    fileReader.readAsArrayBuffer(file);
}

async function configure_file_dialog(reset=false)
{
    reset_before_load=reset;

    try{
        if($("#modal_roms").is(":visible"))
        {
            if(file_slot_file_name.match(/[.]zip$/i))
            {
                await install_roms_from_zip(file_slot_file_name, file_slot_file);
            }
            else
            {
                var romtype = wasm_loadfile(file_slot_file_name, file_slot_file, file_slot_file.byteLength);
                if(romtype != "")
                {
                    await save_rom(file_slot_file_name, romtype, file_slot_file);
                    save_setting(romtype, file_slot_file_name);
                    await load_roms(false);
                }
            }
        }
        else
        {
            $("#file_slot_dialog_label").html(" "+file_slot_file_name);
            //configure file_slot

            var auto_load = false;
            var auto_press_play = false;
            var auto_run = false;

            $("#button_insert_file").removeAttr("disabled");
            $("#div_zip_content").hide();
            $("#button_eject_zip").hide();
            $("#no_disk_rom_msg").hide();

            var return_icon=`&nbsp;<svg width="1em" height="1em" viewBox="0 0 16 16" class="bi bi-arrow-return-left" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M14.5 1.5a.5.5 0 0 1 .5.5v4.8a2.5 2.5 0 0 1-2.5 2.5H2.707l3.347 3.346a.5.5 0 0 1-.708.708l-4.2-4.2a.5.5 0 0 1 0-.708l4-4a.5.5 0 1 1 .708.708L2.707 8.3H12.5A1.5 1.5 0 0 0 14 6.8V2a.5.5 0 0 1 .5-.5z"/></svg>`;

            if(file_slot_file_name.match(/[.](prg|t64)$/i)) 
            {
                auto_run = true;
                reset_before_load = true; //when flashing a prg always reset
            }
            else if(file_slot_file_name.match(/[.]tap$/i)) 
            {
                $("#div_auto_load").show(); auto_load = true;
                $("#div_auto_press_play").show(); auto_press_play = true;
                $("#div_auto_run").hide(); auto_run = false;
                $("#button_insert_file").html("insert tape"+return_icon);
                $("#modal_file_slot").modal();
            }
            else if(file_slot_file_name.match(/[.](d64|g64)$/i)) 
            {
                // If loading from ZIP and there's a previous side, insert directly without dialog
                if (last_zip_archive_name !== null && current_side > 0) {
                    auto_load = false;
                    auto_run = false;
                    reset_before_load = false;
                    insert_file(selected_drive);
                    return;
                }
                
                // Normal case: show dialog with options
                $("#div_auto_load").show();  
                auto_load = true;
                $("#div_auto_run").show(); 
                auto_run = true;
                $("#div_auto_reset").show();
                
                $("#div_auto_press_play").hide();
                $("#button_insert_file").html("insert disk"+return_icon);
                
                if (local_storage_get('vc1541_rom')==null)
                {
                    $("#no_disk_rom_msg").show();
                    $("#button_insert_file").attr("disabled", true);
                }
                if(call_param_dialog_on_disk == false)
                {
                    selected_drive = 8; // default to drive 8 if not specified
                    insert_file(selected_drive);
                }
                else
                {
                    $("#modal_file_slot").modal();
                }
            }
            else if(file_slot_file_name.match(/[.](crt)$/i)) 
            {
            }
            else if(file_slot_file_name.match(/[.](zip)$/i)) 
            {
                $("#div_auto_load").hide();
                $("#div_auto_press_play").hide();
                $("#div_auto_run").hide();
                $("#div_auto_reset").hide();

                $("#div_zip_content").show();
                $("#button_eject_zip").show();
                $("#button_eject_zip").click(function(){
                    $("#modal_file_slot").modal('hide');
                    last_zip_archive_name = null;
                    last_zip_archive = null;
                    current_side = 0; // Reset side counter when ejecting ZIP
                    used_side_numbers = []; // Reset used side numbers
                    $("#drop_zone").html("file slot");
                    $("#drop_zone").css("border", "");
                });

                var zip = new JSZip();
                zip.loadAsync(file_slot_file).then(function (zip) {
                    var list='<ul id="ui_file_list" class="list-group">';
                    var mountable_count=0;
                    var mountable_files = [];
                    var next_side_to_select = current_side + 1;
                    
                    // First scan all files to build used_side_numbers
                    scan_files_for_sides(zip.files);
                    
                    // Helper function to check if a file is the next side
                    function is_next_side(filename, next_side) {
                        const entry = used_side_numbers.find(e => e.filename === filename);
                        return entry && entry.side === next_side;
                    }
                    
                    zip.forEach(function (relativePath, zipfile){
                        if(!relativePath.startsWith("__MACOSX"))
                        {
                            var mountable = relativePath.toLowerCase().match(/[.](zip|prg|t64|d64|g64|tap|crt|vc64)$/i);
                            var next_side = false;
                            
                            if (mountable) {
                                next_side = is_next_side(relativePath, next_side_to_select);
                            }
                            
                            list+='<li '+
                            (mountable ? 'id="li_fileselect'+mountable_count+'"':'')
                            +' class="list-group-item list-group-item-action'+ 
                                (mountable ? '':' disabled')+'">'+relativePath+'</li>';
                            
                            if(mountable) {
                                mountable_files.push({
                                    path: relativePath,
                                    index: mountable_count,
                                    is_next_side: next_side
                                });
                                mountable_count++;
                            }
                        }
                    });
                    list += '</ul>';
                    $("#div_zip_content").html("select a file<br><br>"+ list);
                    
                    queueMicrotask(()=> {                   
                        // Find and select the appropriate file
                        let file_to_select = mountable_files.find(f => f.is_next_side);
                        if(!file_to_select && mountable_count == 1)
                        {//if there is only one file is mountable, also select it, so that the user can hit mount
                            file_to_select = mountable_files[0];
                        }
                        
                        if (file_to_select) {
                            $('#li_fileselect' + file_to_select.index).click();
                        } 
                    });

                    $('#ui_file_list li').click( function (e) {
                        e.preventDefault();
                        if(typeof uncompress_progress !== 'undefined' && uncompress_progress!=null)
                        {
                            return;
                        }
                        $(this).parent().find('li').removeClass('active');
                        $(this).addClass('active');
                        $("#button_insert_file").attr("disabled", true);
                        var path = $(this).text();
                        uncompress_progress='0';
                        zip.file(path).async("uint8array", 
                            function updateCallback(metadata) {
                                let current_progress=metadata.percent.toFixed(0);
                                if(uncompress_progress != current_progress)
                                {
                                    uncompress_progress = current_progress;
                                    $("#button_insert_file").html(`extract ${uncompress_progress}%`);
                                }
                            }).then(function (u8) {
                                file_slot_file_name=path;
                                file_slot_file=u8;
                    
                           /*     if(mountable_count==1)
                                {//in case that there was only one mountable file in the zip, auto mount it
                                    configure_file_dialog(reset_before_load);
                                }        
                                else*/
                                {//file is ready to insert
                                    $("#button_insert_file").html("mount file"+return_icon);
                                    $("#button_insert_file").removeAttr("disabled");
                                }
                                uncompress_progress=null;
                            });
                    });

                    if(mountable_count>1)
                    {
                        last_zip_archive_name = file_slot_file_name;
                        last_zip_archive = file_slot_file;

                        $("#drop_zone").html('<svg width="1.3em" height="1.3em" viewBox="0 0 16 16" class="bi bi-archive-fill" fill="currentColor" xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="M12.643 15C13.979 15 15 13.845 15 12.5V5H1v7.5C1 13.845 2.021 15 3.357 15h9.286zM5.5 7a.5.5 0 0 0 0 1h5a.5.5 0 0 0 0-1h-5zM.8 1a.8.8 0 0 0-.8.8V3a.8.8 0 0 0 .8.8h14.4A.8.8 0 0 0 16 3V1.8a.8.8 0 0 0-.8-.8H.8z"/></svg> zip');
                        $("#drop_zone").css("border", "3px solid var(--green)");
                    }
                    else
                    {
                        $("#drop_zone").html("file slot");
                        $("#drop_zone").css("border", "");

                        last_zip_archive_name = null;
                        last_zip_archive = null; 
                    }

                    if(mountable_count>=1)
                    {
                        $("#modal_file_slot").modal();
                    }
                });

                $("#button_insert_file").html("mount file"+return_icon);
                $("#button_insert_file").attr("disabled", true);
            }

            $("#auto_reset").prop('checked', reset_before_load);
            $("#auto_load").prop('checked', auto_load);
            $("#auto_press_play").prop('checked', auto_press_play);
            $("#auto_run").prop('checked', auto_run);    

            if(file_slot_file_name.match(/[.](prg|t64|crt|vc64)$/i))
            {
                insert_file();
            }
        }    

    } catch(e) {
        console.log(e);
    }
}

selected_drive=0;
last_selected_drive=0;
async function prompt_for_drive()
{
    if(selected_drive>=8)
    {
        insert_file(selected_drive);
        return;
    }
    
 
    let cancel=`<div id="prompt_drive_cancel" class="close" style="position:absolute;top:0.2em;right:0.4em;cursor:pointer" onclick="show_drive_select(false)">×</div>`;
    let_drive_select_stay_open=false;
    show_drive_select=(show)=>{
        if(let_drive_select_stay_open)
        {
            let_drive_select_stay_open=false;
            if(!show) return;
        }

        document.getElementById("div_drive_select").setAttribute('class', `slide-${show?"in":"out"}`);
        if(show)
        {
            $("#div_drive_select").show();
     //       add_pencil_support_to_childs(document.getElementById("drive_select_choice"));
     //       add_pencil_support(document.getElementById("prompt_drive_cancel"));
        }
        else
        {
            setTimeout(()=>$("#div_drive_select").hide(),1000); 
        }
    }

    if(file_slot_file_name.match(/[.](d64|g64)$/i))
    {
        let df_count=0;
        for(let i = 8; i<=9;i++)
            df_count+=Number(wasm_get_config("DRIVE_CONNECT",i));

        if(df_count<=1)
        {
            show_drive_select(false);
            insert_file(8);
        }
        else
        {
            let drv_html=
                `${cancel}
                <div id="drive_select_file" class="gc_choice_text">insert <span class="mx-2 px-2">${file_slot_file_name}</span> into</div>`;
                       
            drv_html+=`<div id="drive_select_choice">`;

            for(var dn=0;dn<df_count;dn++)
            {
                drv_html+=`<button type="button" class="btn btn-primary m-1 mb-2" style="width:20vw" onclick="insert_file(${8+dn});show_drive_select(false);">drive ${8+dn}</button>`;
            }
            drv_html+=`</div>`;
            $("#div_drive_select").html(drv_html);
            show_drive_select(true);
        }
    }
    else
    {
        show_drive_select(false);
        insert_file(0);
    }
}




var port1 = 'none';
var port2 = 'none';
joystick_keydown_map = {
    'ArrowUp':'PULL_UP',
    'ArrowDown':'PULL_DOWN',
    'ArrowLeft':'PULL_LEFT',
    'ArrowRight':'PULL_RIGHT',
    'Space':'PRESS_FIRE'
}
joystick_keyup_map = {
    'ArrowUp':'RELEASE_Y',
    'ArrowDown':'RELEASE_Y',
    'ArrowLeft':'RELEASE_X',
    'ArrowRight':'RELEASE_X',
    'Space':'RELEASE_FIRE'
}


function is_any_text_input_active()
{
    if(typeof editor !== 'undefined' && editor.hasFocus)
        return true;

    var active = false;
    var element = document.activeElement;
    if(element != null)
    {                 
        if(element.tagName != null)
        {
            var type_name = element.tagName.toLowerCase();
            active = type_name == 'input' || type_name == 'textarea';
        }     
    }
    return active;
}
function serialize_key_code(e){
    let mods = ""; let code = e.code;
    if(e.altKey && !code.startsWith('Alt'))
        mods+="Alt+";
    if(e.metaKey && !code.startsWith('Meta'))
        mods+="Meta+";
    if(e.shiftKey && !code.startsWith('Shift'))
        mods+="Shift+";
    if(e.ctrlKey && !code.startsWith('Control'))
        mods+="Ctrl+";
    return mods+code;
}
var shift_pressed_state=false;
function keydown(e) {
    if(is_any_text_input_active())
        return;

    e.preventDefault();
    if(e.repeat)
    {
      //if a key is being pressed for a long enough time, it starts to auto-repeat: 
      //the keydown triggers again and again, and then when it's released we finally get keyup
      //we just have to ignore the autorepeats here
      return;
    }

    if(port1=='keys'||port2=='keys')
    {
        var joystick_cmd = joystick_keydown_map[e.code];
        if(joystick_cmd !== undefined)
        {
            emit_joystick_cmd((port1=='keys'?'1':'2')+joystick_cmd);
            return;
        }
    }

    let serialized_code=serialize_key_code(e);
    for(action_button of custom_keys)
    {
        if(action_button.key == e.key /* e.key only for legacy custom keys*/   
           || action_button.key == serialized_code)
        {
            let running_script=get_running_script(action_button.id);                    
            if(running_script.running == false)
            {
                running_script.action_button_released = false;
            }
            
            let on_screen_button = document.getElementById("ck"+action_button.id);
            on_screen_button?.setAttribute('key-state', 'pressed');

            execute_script(action_button.id, action_button.lang, action_button.script);
            return;
        }
    }

    if(use_symbolic_map && e.code.toLowerCase().startsWith("shift"))
    {
        shift_pressed_state=true;
        return;
    }
    var c64code = translateKey2(e.code, e.key, !use_symbolic_map);
    if(c64code !== undefined)
    {
        if(c64code.modifier != null)
        {
            wasm_schedule_key(c64code.modifier[0], c64code.modifier[1], 1, 0);
        }

        if(use_symbolic_map)
        {
            let active_sym_key_on_keycap=key_pressed_buffer[e.code];
            if( active_sym_key_on_keycap!= undefined && active_sym_key_on_keycap!=null)
            {//don't accept another symkey
                return;
            }
            key_pressed_buffer[e.code]=c64code;
        }
        wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 1, 0);
    }
}

let key_pressed_buffer=[];

function keyup(e) {
    if(is_any_text_input_active())
        return;

    e.preventDefault();

    if(port1=='keys'||port2=='keys')
    {
        var joystick_cmd = joystick_keyup_map[e.code];
        if(joystick_cmd !== undefined)
        {
            let port_id=port1=='keys'?'1':'2';
            if( joystick_cmd=='RELEASE_FIRE'
                ||
                //only release axis on key_up if the last key_down for that axis was the same direction
                port_state[port_id+'x'] == joystick_keydown_map[e.code]
                ||
                port_state[port_id+'y'] == joystick_keydown_map[e.code]
            )
            {
                emit_joystick_cmd(port_id+joystick_cmd);
            }
            return;
        }
    }

    let serialized_code=serialize_key_code(e);
    for(action_button of custom_keys)
    {
        if(action_button.key == e.key /* e.key only for legacy custom keys*/   
           || action_button.key == serialized_code)
        {
            get_running_script(action_button.id).action_button_released = true;
            let on_screen_button = document.getElementById("ck"+action_button.id);
            on_screen_button?.setAttribute('key-state', '');
        }
    }

    if(use_symbolic_map && e.code.toLowerCase().startsWith("shift"))
    {
        if(shift_pressed_state)
        {//when shift is released before the keyup of the shiftkey is done
         //release the shift in c64 too, because the following keyup will not include the shiftkey
            shift_pressed_state=false;
            var c64code = translateKey2(e.code, e.key, use_positional_mapping=true);
            wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 0, 0);
        }
        return;
    }

    if(use_symbolic_map)
    {
        let active_sym_key_on_keycap=key_pressed_buffer[e.code];
        if( active_sym_key_on_keycap!= undefined && active_sym_key_on_keycap!=null)
        {
            wasm_schedule_key(active_sym_key_on_keycap.raw_key[0], active_sym_key_on_keycap.raw_key[1], 0, 0);
            if(active_sym_key_on_keycap.modifier != null )
            {
                wasm_schedule_key(active_sym_key_on_keycap.modifier[0], active_sym_key_on_keycap.modifier[1], 0, 0);
            }    
        }
        key_pressed_buffer[e.code]=null;
        return;
    }

    var c64code = translateKey2(e.code, e.key, !use_symbolic_map);
    if(c64code !== undefined )
    {
        wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 0, 0);
        if(c64code.modifier != null )
        {
            wasm_schedule_key(c64code.modifier[0], c64code.modifier[1], 0, 0);
        }
    }
}

timestampjoy1 = null;
timestampjoy2 = null;
last_touch_cmd = null;
last_touch_fire= null;
/* callback for wasm mainsdl.cpp */
function draw_one_frame()
{
    var gamepads=null;
    if(port1 != 'none' && port1 !='keys' && port1 !='touch')
    {
        gamepads = navigator.getGamepads();        
        var joy1= gamepads[port1];
        
        if(joy1 != null && timestampjoy1 != joy1.timestamp)
        {
            timestampjoy1 = joy1.timestamp;
            handleGamePad('1', joy1);
        }
    }
    if(port2 != 'none' && port2 !='keys' && port2 !='touch')
    {
        if(gamepads==null)
        {
            gamepads = navigator.getGamepads();        
        }
        var joy2= gamepads[port2];
        
        if(joy2 != null && timestampjoy2 != joy2.timestamp)
        {
            timestampjoy2 = joy2.timestamp;
            handleGamePad('2', joy2);
        }
    }
    if(port1 == 'touch')
    {
        handle_touch("1");
    }
    else if(port2 == 'touch')
    {
        handle_touch("2");
    }	
}


function handle_touch(portnr)
{    
    if(v_joystick == null || v_fire == null)
        return;
    try {
        var new_touch_cmd_x = "";
        if(v_joystick.right())
        {
            new_touch_cmd_x = "PULL_RIGHT";
        }
        else if(v_joystick.left())
        {
            new_touch_cmd_x = "PULL_LEFT";
        }
        else
        {
            new_touch_cmd_x = "RELEASE_X";
        }

        var new_touch_cmd_y = "";
        if(v_joystick.up())
        {
            new_touch_cmd_y = "PULL_UP";
        }
        else if(v_joystick.down())
        {
            new_touch_cmd_y = "PULL_DOWN";
        }
        else
        {
            new_touch_cmd_y ="RELEASE_Y";
        }
        var new_fire = (v_fire._pressed?"PRESS_FIRE":"RELEASE_FIRE");
        var new_touch_cmd = portnr + new_touch_cmd_x + new_touch_cmd_y;
        if( last_touch_cmd != new_touch_cmd)
        {
            last_touch_cmd = new_touch_cmd;
            emit_joystick_cmd(portnr+new_touch_cmd_x);
            emit_joystick_cmd(portnr+new_touch_cmd_y);
            //play_sound(audio_df_step);
            v_joystick.redraw_base(new_touch_cmd);
        }
        var new_touch_fire = portnr + new_fire;
        if( last_touch_fire != new_touch_fire)
        {
            last_touch_fire = new_touch_fire;
            emit_joystick_cmd(new_touch_fire);
        }
    } catch (error) {
        console.error("error while handle_touch: "+ error);        
    }
}

function handleGamePad(portnr, gamepad)
{
    if(live_debug_output)
    {
        var axes_output="";
        for(var axe of gamepad.axes)
        {
            axes_output += axe.toFixed(2)+", ";
        }
        
        var btns_output = "";
        for(var btn of gamepad.buttons)
        {
            btns_output += (btn.pressed ? "1":"0")+ ", ";
        }

        Module.print(`controller ${gamepad.id}, mapping= ${gamepad.mapping}`);
        Module.print(`${gamepad.axes.length} axes= ${axes_output}`);
        Module.print(`${gamepad.buttons.length} btns= ${btns_output}`);
    }

    const horizontal_axis = 0;
    const vertical_axis = 1;

    var bReleaseX=true;
    var bReleaseY=true;

    for(let stick=0; stick<=gamepad.axes.length/2;stick+=2)
    {
        if(bReleaseX && 0.5<gamepad.axes[stick+horizontal_axis])
        {
            emit_joystick_cmd(portnr+"PULL_RIGHT");
            bReleaseX=false;
        }
        else if(bReleaseX && -0.5>gamepad.axes[stick+horizontal_axis])
        {
            emit_joystick_cmd(portnr+"PULL_LEFT");
            bReleaseX=false;
        }
 
        if(bReleaseY && 0.5<gamepad.axes[stick+vertical_axis])
        {
            emit_joystick_cmd(portnr+"PULL_DOWN");
            bReleaseY=false;
        }
        else if(bReleaseY && -0.5>gamepad.axes[stick+vertical_axis])
        {
            emit_joystick_cmd(portnr+"PULL_UP");
            bReleaseY=false;
        }
    }

    if(gamepad.buttons.length > 15 && bReleaseY && bReleaseX)
    {
        if(gamepad.buttons[12].pressed)
        {bReleaseY=false;
            emit_joystick_cmd(portnr+"PULL_UP");   
        }
        else if(gamepad.buttons[13].pressed)
        {bReleaseY=false;
            emit_joystick_cmd(portnr+"PULL_DOWN");   
        }
        else
        {
            bReleaseY=true;
        }
        if(gamepad.buttons[14].pressed)
        {bReleaseX=false;
            emit_joystick_cmd(portnr+"PULL_LEFT");   
        }
        else if(gamepad.buttons[15].pressed)
        {bReleaseX=false;
            emit_joystick_cmd(portnr+"PULL_RIGHT");   
        }
        else
        {
            bReleaseX=true;
        }
    }


    if(bReleaseX && bReleaseY)
    {
        emit_joystick_cmd(portnr+"RELEASE_XY");
    }
    else if(bReleaseX)
    {
        emit_joystick_cmd(portnr+"RELEASE_X");

    }
    else if(bReleaseY)
    {
        emit_joystick_cmd(portnr+"RELEASE_Y");
    }


    var bFirePressed=false;
    for(var i=0; i<gamepad.buttons.length && i<12;i++)
    {
        if(gamepad.buttons[i].pressed)
        {
            bFirePressed=true;
        }
    }

    emit_joystick_cmd(portnr + (bFirePressed?"PRESS_FIRE":"RELEASE_FIRE"));
}

var port_state={};
function emit_joystick_cmd(command)
{
    var port = command.substring(0,1);
    var cmd  = command.substring(1); 
  
    if(cmd == "PULL_RIGHT")
    {
        port_state[port+'x'] = cmd;
    }
    else if(cmd == "PULL_LEFT")
    {
        port_state[port+'x'] = cmd;
    }
    else if(cmd == "RELEASE_X")
    {
        port_state[port+'x'] = cmd;
    }
    else if(cmd == "PULL_UP")
    {
        port_state[port+'y'] = cmd;
    }
    else if(cmd == "PULL_DOWN")
    {
        port_state[port+'y'] = cmd;
    }
    else if(cmd == "RELEASE_Y")
    {
        port_state[port+'y'] = cmd;
    }
    else if(cmd == "RELEASE_XY")
    {
        port_state[port+'x'] = "RELEASE_X";
        port_state[port+'y'] = "RELEASE_Y";
    }
    else if(cmd=="PRESS_FIRE")
    {
        port_state[port+'fire']= cmd;
    }
    else if(cmd=="RELEASE_FIRE")
    {
        port_state[port+'fire']= cmd;
    }

    send_joystick(PORT_ACCESSOR.MANUAL, port, command);
/*
    console.log("portstate["+port+"x]="+port_state[port+'x']);
    console.log("portstate["+port+"y]="+port_state[port+'y']);
*/

}

const PORT_ACCESSOR = {
    MANUAL: 'MANUAL',
    BOT: 'BOT'
}

var current_port_owner = {
    1:PORT_ACCESSOR.MANUAL,
    2:PORT_ACCESSOR.MANUAL,
}; 

function set_port_owner(port, new_owner)
{
    var previous_owner=current_port_owner[port];
    current_port_owner[port]=new_owner;
    if(new_owner==PORT_ACCESSOR.MANUAL)
    {
       restore_manual_state(port);
    }
    return previous_owner;
}
function send_joystick( accessor, port, command )
{
    if(accessor == current_port_owner[port])
    {
        wasm_joystick(command);
    }
}

function restore_manual_state(port)
{
    if(port_state[port+'x'] !== undefined && !port_state[port+'x'].includes("RELEASE")) 
    {
        wasm_joystick( port + port_state[port+'x'] );
    }
    if(port_state[port+'y'] !== undefined && !port_state[port+'y'].includes("RELEASE")) 
    {
        wasm_joystick( port + port_state[port+'y'] );
    }
    if(port_state[port+'fire'] !== undefined && !port_state[port+'fire'].includes("RELEASE")) 
    {
        wasm_joystick( port + port_state[port+'fire'] );
    }
}



function InitWrappers() {
    wasm_loadfile = Module.cwrap('wasm_loadFile', 'string', ['string', 'array', 'number','number']);
    wasm_key = Module.cwrap('wasm_key', 'undefined', ['number', 'number', 'number']);
    wasm_toggleFullscreen = Module.cwrap('wasm_toggleFullscreen', 'undefined');
    wasm_joystick = Module.cwrap('wasm_joystick', 'undefined', ['string']);
    wasm_reset = Module.cwrap('wasm_reset', 'undefined');
    wasm_halt = Module.cwrap('wasm_halt', 'undefined');
    wasm_run = Module.cwrap('wasm_run', 'undefined');
    wasm_take_user_snapshot = Module.cwrap('wasm_take_user_snapshot', 'string');

    wasm_create_renderer = Module.cwrap('wasm_create_renderer', 'undefined', ['string']);
    wasm_set_warp = Module.cwrap('wasm_set_warp', 'undefined', ['number']);
    wasm_set_borderless = Module.cwrap('wasm_set_borderless', 'undefined', ['number']);
    wasm_press_play = Module.cwrap('wasm_press_play', 'undefined');
    wasm_press_stop = Module.cwrap('wasm_press_stop', 'undefined');
    wasm_rewind = Module.cwrap('wasm_rewind', 'undefined');
    wasm_sprite_info = Module.cwrap('wasm_sprite_info', 'string');
    wasm_set_sid_model = Module.cwrap('wasm_set_sid_model', 'undefined', ['number']);

    wasm_cut_layers = Module.cwrap('wasm_cut_layers', 'undefined', ['number']);

    wasm_rom_info = Module.cwrap('wasm_rom_info', 'string');
    wasm_rom_classify = function (rom_data) {
        let result = Module.ccall('wasm_rom_classify', 'string', ['array','number'], [rom_data, rom_data.byteLength]);
        return JSON.parse(result);
    }

    wasm_set_2nd_sid = Module.cwrap('wasm_set_2nd_sid', 'undefined', ['number']);

    wasm_set_sid_engine = Module.cwrap('wasm_set_sid_engine', 'undefined', ['string']);

    const _wasm_get_cpu_cycles = Module.cwrap('wasm_get_cpu_cycles', 'number');
    wasm_get_cpu_cycles = () => Number(_wasm_get_cpu_cycles());

    wasm_set_color_palette = Module.cwrap('wasm_set_color_palette', 'undefined', ['string']);

    wasm_schedule_key = Module.cwrap('wasm_schedule_key', 'undefined', ['number', 'number', 'number', 'number']);

    wasm_peek = Module.cwrap('wasm_peek', 'number', ['number']);
    wasm_poke = Module.cwrap('wasm_poke', 'undefined', ['number', 'number']);
    wasm_retro_shell_get_text = Module.cwrap('wasm_retro_shell_get_text', 'string');
    wasm_retro_shell_get_cursor = Module.cwrap('wasm_retro_shell_get_cursor', 'number');
    wasm_retro_shell_press_key = Module.cwrap('wasm_retro_shell_press_key', 'undefined', ['number']);
    wasm_retro_shell_press_special = Module.cwrap('wasm_retro_shell_press_special', 'undefined', ['number','number']);
    wasm_export_disk = Module.cwrap('wasm_export_disk', 'string',['number']);
    wasm_configure = Module.cwrap('wasm_configure', 'undefined', ['string', 'number']);
    wasm_get_config = Module.cwrap('wasm_get_config', 'number', ['string', 'number']);
    wasm_write_string_to_ser = Module.cwrap('wasm_write_string_to_ser', 'undefined', ['string']);
    wasm_print_error = Module.cwrap('wasm_print_error', 'undefined', ['number']);

    wasm_get_sound_buffer_address = Module.cwrap('wasm_get_sound_buffer_address', 'number');
    wasm_copy_into_sound_buffer = Module.cwrap('wasm_copy_into_sound_buffer', 'number');
    wasm_set_sample_rate = Module.cwrap('wasm_set_sample_rate', 'undefined', ['number']);
    wasm_auto_type = Module.cwrap('wasm_auto_type', 'undefined', ['string']);
    wasm_has_disk = Module.cwrap('wasm_has_disk', 'number', ['string']);
    wasm_eject_disk = Module.cwrap('wasm_eject_disk', 'undefined', ['string']);

    const drive_loudness_slider = document.getElementById('drive_loudness_slider');
    set_drive_loudness = (new_volume)=>{
        const volume = parseFloat(new_volume);
        current_sound_volume = volume*2.5;
        drive_loudness = current_sound_volume;
        console.log(`drive loudness set to: ${volume * 100}%`);
        $("#drive_loudness_text").text(`drive loudness = ${Math.round(volume * 100)}%`)
        save_setting('drive_loudness', new_volume);
    }
    drive_loudness_slider.addEventListener('input', (event) => {
        set_drive_loudness(event.target.value);
    });
 
    let loaded_drive_loudness=load_setting('drive_loudness', 0.25);
    set_drive_loudness(loaded_drive_loudness);
    $("#drive_loudness_slider").val(loaded_drive_loudness);


    const volumeSlider = document.getElementById('volume-slider');
    set_volume = (new_volume)=>{
        const volume = parseFloat(new_volume);
        current_sound_volume = volume*5;
        if(typeof gainNode !== "undefined") 
            gainNode.gain.value = current_sound_volume;
        console.log(`Volume set to: ${volume * 100}%`);
        $("#volumetext").text(`sound volume = ${Math.round(volume * 100)}%`)
        save_setting('master_sound_volume', new_volume);
    }
    volumeSlider.addEventListener('input', (event) => {
        set_volume(event.target.value);
    });
 
    let loaded_vol=load_setting('master_sound_volume', 0.5);
    set_volume(loaded_vol);
    $("#volume-slider").val(loaded_vol);

    resume_audio=async ()=>{
        try {
            await audioContext.resume();  
        }
        catch(e) {
            console.error(e); console.error("try to setup audio from scratch...");
            try {
                await audioContext.close();
            }
            finally
            {
                audio_connected=false; 
                audioContext=new AudioContext();
            }
        }
    }

    connect_audio_processor = async () => {
        if(audioContext.state !== 'running') {
            await resume_audio();  
        }
        if(audio_connected==true)
            return; 
        if(audioContext.state !== 'running') {
            return;  
        }
        audio_connected=true;
        wasm_set_sample_rate(audioContext.sampleRate);
        console.log("try connecting audioprocessor");           
        await audioContext.audioWorklet.addModule('js/vc64_audioprocessor.js');
        worklet_node = new AudioWorkletNode(audioContext, 'vc64_audioprocessor', {
            outputChannelCount: [1],
            numberOfInputs: 0,
            numberOfOutputs: 1
        });
        
        let sound_buffer_address = wasm_get_sound_buffer_address();
        soundbuffer_slots_mono=[];
        for(slot=0;slot<12;slot++)
        {
            soundbuffer_slots_mono.push(
                new Float32Array(Module.HEAPF32.buffer, sound_buffer_address+(slot*1024)*4, 1024));
        }

        empty_shuttles=new RingBuffer(12);
        worklet_node.port.onmessage = (msg) => {
            //direct c function calls with preceeding Module._ are faster than cwrap
            let samples=Module._wasm_copy_into_sound_buffer();
            let shuttle = msg.data;
            if(samples<1024)
            {
                if(shuttle!="empty")
                {
                    empty_shuttles.write(shuttle);
                }
                return;
            }
            let slot=0;
            while(samples>=1024)
            {
                if(shuttle == null || shuttle=="empty")
                {
                    if(!empty_shuttles.isEmpty())
                    {
                        shuttle = empty_shuttles.read();
                    }
                    else
                    {
                      return;
                    }
                }
                shuttle.set(soundbuffer_slots_mono[slot++]);
                worklet_node.port.postMessage(shuttle, [shuttle.buffer]);
                shuttle=null;
                samples-=1024;
            }            
        };
        worklet_node.port.onmessageerror = (msg) => {
            console.log("audio processor error:"+msg);
        };

        gainNode = audioContext.createGain();
        gainNode.gain.value = current_sound_volume;
        worklet_node.connect(gainNode);
        gainNode.connect(audioContext.destination);
//        worklet_node.connect(audioContext.destination);        
    }

    connect_audio_processor_stereo = async () => {
        if(audioContext.state !== 'running') {
            await resume_audio();  
        }
        if(audio_connected==true)
            return; 
        if(audioContext.state !== 'running') {
            return;  
        }
        audio_connected=true;
        wasm_set_sample_rate(audioContext.sampleRate);
        console.log("try connecting audioprocessor");           
        await audioContext.audioWorklet.addModule('js/vc64_audioprocessor_stereo.js');
        worklet_node_stereo = new AudioWorkletNode(audioContext, 'vc64_audioprocessor_stereo', {
            outputChannelCount: [2],
            numberOfInputs: 0,
            numberOfOutputs: 1
        });

        let sound_buffer_address = wasm_get_sound_buffer_address();
        soundbuffer_slots_stereo=[];
        for(slot=0;slot<12;slot++)
        {
            soundbuffer_slots_stereo.push(
                new Float32Array(Module.HEAPF32.buffer, sound_buffer_address+(slot*2048)*4, 2048));
        }

        empty_shuttles_stereo=new RingBuffer(16);
        worklet_node_stereo.port.onmessage = (msg) => {
            //direct c function calls with preceeding Module._ are faster than cwrap
            let samples=Module._wasm_copy_into_sound_buffer_stereo();
            let shuttle = msg.data;
            if(samples<1024)
            {
                if(shuttle!="empty")
                {
                    empty_shuttles_stereo.write(shuttle);
                }
                return;
            }
            let slot=0;
            while(samples>=1024) 
            {
                if(shuttle == null || shuttle=="empty")
                {
                    if(!empty_shuttles_stereo.isEmpty())
                    {
                        shuttle = empty_shuttles_stereo.read();
                    }
                    else
                    {
                      return;
                    }
                }
                shuttle.set(soundbuffer_slots_stereo[slot++]);
                worklet_node_stereo.port.postMessage(shuttle, [shuttle.buffer]);
                shuttle=null;
                samples-=1024;
            }            
        };
        worklet_node_stereo.port.onmessageerror = (msg) => {
            console.log("audio processor error:"+msg);
        };
        gainNode = audioContext.createGain();
        gainNode.gain.value = current_sound_volume;
        worklet_node_stereo.connect(gainNode);
        gainNode.connect(audioContext.destination);
//        worklet_node_stereo.connect(audioContext.destination);        
    }


//---
    config_audio_thread = async function (audio_device)
    {
        //close current device
        Module._wasm_close_main_thread_audio();     

        if(typeof worklet_node !== 'undefined')
        {
            audio_connected=false;
            worklet_node.port.postMessage(null);
            worklet_node.disconnect();
            document.removeEventListener('click', connect_audio_processor, false);                
        }

        if(typeof worklet_node_stereo !== 'undefined')
        {
            worklet_node_stereo.port.postMessage(null);
            worklet_node_stereo.disconnect();
            document.removeEventListener('click', connect_audio_processor_stereo, false);
        }
        audio_connected=false;

        current_audio_device=audio_device;

        //open and unlock new audio device

        if(current_audio_device == 'main thread (mono)')
        {
            Module._wasm_open_main_thread_audio();
        }
        unlock_WebAudio();
        add_unlock_user_action();
    }

    add_unlock_user_action = function(){
         //in case we did go suspended reinstall the unlock events
        document.removeEventListener('click',unlock_WebAudio);
        document.addEventListener('click',unlock_WebAudio, false);

        //iOS safari does not bubble click events on canvas so we add this extra event handler here
        let canvas=document.getElementById('canvas');
        canvas.removeEventListener('touchstart',unlock_WebAudio);
        canvas.addEventListener('touchstart',unlock_WebAudio,false);    
    }
    remove_unlock_user_action = function(){
        //if it runs we dont need the unlock handlers, has no effect when handler already removed 
        document.removeEventListener('click',unlock_WebAudio);
        document.getElementById('canvas').removeEventListener('touchstart',unlock_WebAudio);
    }

    //when app becomes hidden/visible
    window.addEventListener("visibilitychange", async () => {
        if(document.visibilityState == "hidden") {
            console.log("visibility=hidden");
            let is_full_screen=document.fullscreenElement!=null;
            console.log("fullscreen="+is_full_screen);
            if(!is_full_screen)
            {//safari bug: goes visible=hidden when entering fullscreen
             //in that case don't disable the audio 
                try { audioContext.suspend(); } catch(e){ console.error(e);}
            }
        }
        else
        {
            try { await unlock_WebAudio(); } catch(e){ console.error(e);}
            add_unlock_user_action();
        }
        if(document.visibilityState === "visible" && wakeLock !== null)
        {
            if(is_running())
            {
//                alert("req wakelock again "+document.visibilityState);
                set_wake_lock(true);
            }
        }
    });

    //when app is going to background
    window.addEventListener('blur', ()=>{
        Module._wasm_keyboard_reset();
        //reset touch on virtual joystick
 //       if(v_joystick !==null) v_joystick._touchIdx=null;
 //       if(v_fire !==null) v_fire._touchIdx=null;
    });

    //when app is coming to foreground again
    window.addEventListener('focus', async ()=>{ 
        Module._wasm_keyboard_reset();
        //reset touch on virtual joystick
//        if(v_joystick !==null) v_joystick._touchIdx=null;
//        if(v_fire !==null) v_fire._touchIdx=null;
    });
    

    audioContext.onstatechange = () => {
        let state = audioContext.state;
        console.error(`audioContext.state=${state}`);
        if(state!=='running'){
            add_unlock_user_action();
        }
        else {
            remove_unlock_user_action();
        }
    }
    unlock_WebAudio=async function() {
        try { 
            if(current_audio_device == 'main thread (mono)')
            {
                if(audioContext.state !== 'running') {
                    //for floppy drive sounds
                    await audioContext.resume();  
                }
            }
            else if(current_audio_device == 'mono audio')
            {
                await connect_audio_processor();
            }
            else if(current_audio_device == 'stereo audio')
            {
                await connect_audio_processor_stereo();
            }
            if(audioContext.state==="running")
            {
                remove_unlock_user_action();
            }
        } 
        catch(e){ console.error(e);}

        try { 
            set_wake_lock(use_wake_lock);
        } catch(e){ console.error(e);}
    }

    set_audio_device = function (audio_device) {
        if(audio_device !== 'mono audio' && audio_device !== 'stereo audio')
        {
            audio_device='mono audio';
        }
        $("#button_audio_device").text(audio_device);
        config_audio_thread(audio_device);
    }
    $('#choose_audio_device a').click(function () 
    {
        let audio_device=$(this).text();
        set_audio_device(audio_device);
        save_setting('audio_device',audio_device)
        $("#modal_settings").focus();
    });    
    set_audio_device(load_setting('audio_device', 'mono audio'));


//----

    get_audio_context=function() {
        if(current_audio_device.includes('main thread'))
        {
            if (typeof Module === 'undefined'
            || typeof Module.SDL2 == 'undefined'
            || typeof Module.SDL2.audioContext == 'undefined')
            {
                return null;
            }
            else
            {
                return Module.SDL2.audioContext;
            }
        }
        else
            return audioContext;
    }
    window.addEventListener('message', async event => {
        if(event.data == "poll_state")
        {
            window.parent.postMessage({ msg: 'render_run_state', value: is_running(), is_warping:  Module._wasm_is_warping() },"*");
            var audio_context=get_audio_context(); 
            window.parent.postMessage({ msg: 'render_current_audio_state', 
                value: audio_context == null ? 'suspended' : audio_context.state},"*"); 
        }
        else if(event.data == "button_run()")
        {
            if(required_roms_loaded)
            {
                app.button_run_click();
                window.parent.postMessage({ msg: 'render_run_state', value: is_running(), is_warping:  Module._wasm_is_warping() },"*");
            }
        }
        else if(event.data == "toggle_audio()")
        {
            var context = get_audio_context();
            if (context !=null)
            {
                if(context.state == 'suspended') {
                    context.resume();
                }
                else if (context.state == 'running')
                {
                    context.suspend();
                }
            }
            window.parent.postMessage({ msg: 'render_current_audio_state', 
                value: context == null ? 'suspended' : context.state },"*");
        }
        else if(event.data == "open_zip()")
        {
            var modal = $('#modal_file_slot'); 
            if(modal.is(':visible'))
            {
                modal.modal('hide');
            }
            else
            {
                if(required_roms_loaded && last_zip_archive_name != null)
                {
                    file_slot_file_name = last_zip_archive_name;
                    file_slot_file = last_zip_archive;
                    configure_file_dialog();
                }
            }
        }
        else if(event.data.cmd == "script")
        {
            let AsyncFunction = Object.getPrototypeOf(async function(){}).constructor
            let js_script_function=new AsyncFunction(event.data.script);
            js_script_function();
        }
        else if(event.data.cmd == "load")
        {
            async function copy_to_local_storage(rom_id, romtype, byteArray)
            {
                if(romtype != "")
                {
                    await save_rom(rom_id, romtype, byteArray);
                    save_setting(romtype, rom_id);
                    await load_roms(false);
                }
            }

            let with_reset=false;
            //check if any roms should be preloaded first... 
            //the zip goes first, so that single roms can override its content
            if(event.data.roms_zip !== undefined)
            {
                await install_roms_from_zip("roms.zip", event.data.roms_zip);
            }
            if(event.data.floppy_rom !== undefined)
            {
                let byteArray = event.data.floppy_rom;
                let rom_type=wasm_loadfile("1541.rom", byteArray, byteArray.byteLength);
                await copy_to_local_storage("1541.rom", rom_type, byteArray);
                with_reset=true;
            }
            if(event.data.basic_rom !== undefined)
            {
                let byteArray = event.data.basic_rom;
                let rom_type=wasm_loadfile("basic.rom", byteArray, byteArray.byteLength);
                await copy_to_local_storage("basic.rom", rom_type, byteArray);
                with_reset=true;
            }
            if(event.data.kernal_rom !== undefined)
            {
                let byteArray = event.data.kernal_rom;
                let rom_type=wasm_loadfile("kernal.rom", byteArray, byteArray.byteLength);
                await copy_to_local_storage("kernal.rom", rom_type, byteArray);
                with_reset=true;
            }
            if(event.data.charset_rom !== undefined)
            {
                let byteArray = event.data.charset_rom;
                let rom_type=wasm_loadfile("charset.rom", byteArray, byteArray.byteLength);
                await copy_to_local_storage("charset.rom", rom_type, byteArray);
                with_reset=true;
            }
            if(with_reset){
                wasm_reset();
                reset_keyboard();
            }
            if(event.data.file_name !== undefined && event.data.file !== undefined)
            {
                file_slot_file_name = event.data.file_name;
                file_slot_file = event.data.file;
                //if there is still a zip file in the fileslot, eject it now
                $("#button_eject_zip").click();
                configure_file_dialog(reset=false);
            }
        }
    }); 
    
    dark_switch = document.getElementById('dark_switch');


    $('#modal_roms').on('hidden.bs.modal', async function () {
        //check again if required roms are there when user decides to exit rom-dialog 
        if(required_roms_loaded == false)
        {//if they are still missing ... we make the decision for the user and 
         //just load the open roms for him instead ...
            await fetchOpenROMS(open_roms_choice());
        }
        load_parameter_link();
    });

    loadTheme();
    dark_switch.addEventListener('change', () => {
        setTheme();
    });
    
    //--- mouse pointer lock
    canvas = document.querySelector('canvas');
    canvas.requestPointerLock = canvas.requestPointerLock ||
                                canvas.mozRequestPointerLock;

    document.exitPointerLock = document.exitPointerLock ||
                            document.mozExitPointerLock;

    has_pointer_lock=false;
    try_to_lock_pointer=0;
    has_pointer_lock_fallback=false;
    window.last_mouse_x=0;
    window.last_mouse_y=0;

    is_pointer_lock_supported = 'pointerLockElement' in document ||
            'requestPointerLock' in Element.prototype;

    request_pointerlock = async function() {
        if(!is_pointer_lock_supported)
        {
            if(!has_pointer_lock_fallback)
            {
                add_pointer_lock_fallback();      
            }
            return;
        }
        if(!has_pointer_lock && try_to_lock_pointer <20)
        {
            try_to_lock_pointer++;
            try {
                if(has_pointer_lock_fallback) {remove_pointer_lock_fallback();}
                await canvas.requestPointerLock();
                try_to_lock_pointer=0;
            } catch (error) {
                await sleep(100);
                await request_pointerlock();                
            }
        }
    };
    
    window.add_pointer_lock_fallback=()=>{
        document.addEventListener("mousemove", updatePosition_fallback, false); 
        document.addEventListener("mousedown", mouseDown, false);
        document.addEventListener("mouseup", mouseUp, false);
        has_pointer_lock_fallback=true;
    };
    window.remove_pointer_lock_fallback=()=>{
        document.removeEventListener("mousemove", updatePosition_fallback, false); 
        document.removeEventListener("mousedown", mouseDown, false);
        document.removeEventListener("mouseup", mouseUp, false);
        has_pointer_lock_fallback=false;
    };
    document.addEventListener('pointerlockerror', add_pointer_lock_fallback, false);

    // Hook pointer lock state change events for different browsers
    document.addEventListener('pointerlockchange', lockChangeAlert, false);
    document.addEventListener('mozpointerlockchange', lockChangeAlert, false);

    function lockChangeAlert() {
        if (document.pointerLockElement === canvas ||
            document.mozPointerLockElement === canvas) {
            has_pointer_lock=true;
//            console.log('The pointer lock status is now locked');
            document.addEventListener("mousemove", updatePosition, false);
            document.addEventListener("mousedown", mouseDown, false);
            document.addEventListener("mouseup", mouseUp, false);

        } else {
//            console.log('The pointer lock status is now unlocked');  
            document.removeEventListener("mousemove", updatePosition, false);
            document.removeEventListener("mousedown", mouseDown, false);
            document.removeEventListener("mouseup", mouseUp, false);

            has_pointer_lock=false;
        }
    }
    var mouse_port=1;
    function updatePosition(e) {
        if(e.movementX != 0 || e.movementY !=0)
            Module._wasm_mouse(mouse_port,e.movementX,e.movementY);
    }
    function updatePosition_fallback(e) {
        let movementX=e.screenX-window.last_mouse_x;
        let movementY=e.screenY-window.last_mouse_y;
        window.last_mouse_x=e.screenX;
        window.last_mouse_y=e.screenY;
        let border_speed=4;
        let border_pixel=2;
    
        if(e.screenX<=border_pixel)
          movementX=-border_speed;
        if(e.screenX>=window.innerWidth-border_pixel)
          movementX=border_speed;
        if(e.screenY<=border_pixel)
          movementY=-border_speed;
        if(e.screenY>=window.innerHeight-border_pixel)
          movementY=border_speed;        
        Module._wasm_mouse(mouse_port,movementX*8,movementY*8);  
    }
    function mouseDown(e) {
        Module._wasm_mouse_button(mouse_port,e.which, 1/* down */);
    }
    function mouseUp(e) {
        Module._wasm_mouse_button(mouse_port,e.which, 0/* up */);
    }

    //--
    mouse_touchpad_port=1;
    mouse_touchpad_move_touch=null;
    mouse_touchpad_left_button_touch=null;
    mouse_touchpad_right_button_touch=null;

    function emulate_mouse_touchpad_start(e)
    {
        for (var i=0; i < e.changedTouches.length; i++) {
            let touch = e.changedTouches[i];
        
            let mouse_touchpad_move_area= left_handed ? 
                    touch.clientX >= window.innerWidth/2:
                    touch.clientX < window.innerWidth/2;
            let mouse_touchpad_button_area=!mouse_touchpad_move_area;

            if(mouse_touchpad_button_area)
            {
                let left_button = touch.clientY >= window.innerHeight/2;
                if(left_button)
                {
                    mouse_touchpad_left_button_touch=touch; 
                    Module._wasm_mouse_button(mouse_touchpad_port,1, 1/* down */);                
                }
                else
                {
                    mouse_touchpad_right_button_touch=touch; 
                    Module._wasm_mouse_button(mouse_touchpad_port,3, 1/* down */);                
                }
            }
            else
            {
                mouse_touchpad_move_touch=touch;
            }

        }
    }
    function emulate_mouse_touchpad_move(e)
    {
        for (var i=0; i < e.changedTouches.length; i++) {
            let touch = e.changedTouches[i];
            if(mouse_touchpad_move_touch!=null && 
                mouse_touchpad_move_touch.identifier== touch.identifier)
            {
                Module._wasm_mouse(
                    mouse_touchpad_port,
                    (touch.clientX-mouse_touchpad_move_touch.clientX)*8,
                    (touch.clientY-mouse_touchpad_move_touch.clientY)*8
                );
                mouse_touchpad_move_touch=touch;
            }
        }
    }
    function emulate_mouse_touchpad_end(e)
    {
        for (var i=0; i < e.changedTouches.length; i++) {
            let touch = e.changedTouches[i];
            if(mouse_touchpad_move_touch!=null && 
                mouse_touchpad_move_touch.identifier== touch.identifier)
            {
                mouse_touchpad_move_touch=null;
            }
            else if(mouse_touchpad_left_button_touch != null && 
                mouse_touchpad_left_button_touch.identifier == touch.identifier)
            {
                Module._wasm_mouse_button(mouse_touchpad_port,1, 0/* down */);
                mouse_touchpad_left_button_touch=null;
            }
            else if(mouse_touchpad_right_button_touch != null && 
                mouse_touchpad_right_button_touch.identifier == touch.identifier)
            {
                Module._wasm_mouse_button(mouse_touchpad_port,3, 0/* down */);
                mouse_touchpad_right_button_touch=null;
            }
        }
    }
    //check if call_param_mouse is set
    call_param_mouse=false;
    if(call_param_mouse)
    {
        if(call_param_touch==true)
        {
            port1="mouse touchpad";
            $('#port1').val(port1);
            mouse_touchpad_pattern=port1;
            mouse_touchpad_port=1;
            document.addEventListener('touchstart',emulate_mouse_touchpad_start, false);
            document.addEventListener('touchmove',emulate_mouse_touchpad_move, false);
            document.addEventListener('touchend',emulate_mouse_touchpad_end, false);
            if(port2=="touch")
            {
                port2="none";
                $('#port2').val(port2);
            }    
        }
        else
        { 
            port1="mouse";
            $('#port1').val(port1);
            canvas.addEventListener('click', request_pointerlock);
        }
    }
    //--

    installKeyboard();
    add_click("button_keyboard", function(){
        $('#virtual_keyboard').collapse('toggle');
        setTimeout( scaleVMCanvas, 500);
        setTimeout( hide_all_tooltips, 1000);
    });



    window.addEventListener("orientationchange", function() {
      setTimeout( scaleVMCanvas, 500);
    });

    window.addEventListener("resize", function() {
      setTimeout( scaleVMCanvas, 500);
    });
    
    $('#navbar').on('hide.bs.collapse', function () {
        //close all open tooltips on hiding navbar
        hide_all_tooltips();
    });

    $('#navbar').on('shown.bs.collapse', function () { 
    });

    setTimeout(iPadOS27TopBlurBugfix, 200);

    add_click("button_show_menu", function() {
        $('#navbar').collapse('toggle');
    });
    burger_time_out_handle=null
    burger_button=null;
    menu_button_fade_in = function () {
        if(burger_button == null)
        {
            burger_button = $("#button_show_menu");
        }
        
        burger_button.fadeTo( "slow", 1.0 );
        
        if(burger_time_out_handle != null)
        {
            clearTimeout(burger_time_out_handle);
        }
        burger_time_out_handle = setTimeout(function() {
            if($("#navbar").is(":hidden"))
            {
                burger_button.fadeTo( "slow", 0.0 );
            }
        },4500);    
    };

    //make the menubutton not visible until a click or a touch
    menu_button_fade_in();
    burger_button.hover(function(){ menu_button_fade_in();});

    window.addEventListener("pointerdown", function() {
        menu_button_fade_in();
    });



    show_drive_config = (c)=>{

        let drv8_connected = wasm_get_config("DRIVE_CONNECT",8)==1;
        let drv9_connected = wasm_get_config("DRIVE_CONNECT",9)==1;

        $("#button_floppy_drive_count").text(`connected drives = ${drv8_connected && drv9_connected ? "two" : "one"}`);
        $('#div_drives').html(`
            ${drv8_connected?"<span style='display:inline-block'>drive 8 <svg style='width:1.5em;height:1.5em'><use xlink:href='img/sprites.svg#floppy_cable'/></svg></span>":""} 
            ${drv9_connected?"<span style='display:inline-block'>drive 9 <svg style='width:1.5em;height:1.5em'><use xlink:href='img/sprites.svg#floppy_cable'/></svg></span><br>"
                +"<b style='color:#d2691e'>WARNING</b> - Most modern disk based demos require a single drive on the bus. These demos are not compatible with two drives connected.":""} 
            ${local_storage_get('vc1541_rom')==null?"<span>1541 ROM</span>is missing, Please provide a rom under 'C64 system roms' to connect floppy drives":""}
        `);
        document.getElementById("button_floppy_drive_count").disabled = local_storage_get('vc1541_rom')==null;
    }

set_floppy_drive_count(load_setting('floppy_drive_count', '1'));


function set_floppy_drive_count(drive_count) {
    $("#button_floppy_drive_count").text(`connected drives = ${drive_count==1?"one":"two"}`);
    wasm_configure("DRIVE9_CONNECT",  drive_count==2);
    show_drive_config();
}
$('#choose_floppy_drive_count a').click(function () 
{
    let drive_count_text=$(this).text();
    let drive_count=drive_count_text==="one" ? 1 : 2;
    set_floppy_drive_count(drive_count);
    save_setting('floppy_drive_count',drive_count);
    $("#modal_settings").focus();
});




    add_click("button_settings", function() {
        $('#modal_settings').modal('show');        
    });

    function show_settings_tab(tab){
        let c64 = tab == 'c64';
        $('#settings_c64').toggle(c64);
        $('#settings_emulator').toggle(!c64);
        $('#settings_tab_desc_c64').toggle(c64);
        $('#settings_tab_desc_emulator').toggle(!c64);
        $('#sel_settings_c64').toggleClass('active', c64);
        $('#sel_settings_emulator').toggleClass('active', !c64);
        save_setting('settings_tab', tab);
    }
    function select_settings_tab(e, tab){
        e.preventDefault();
        show_settings_tab(tab);
        let body = document.querySelector('#modal_settings .modal-body');
        if(body.getBoundingClientRect().top < 0)
            body.scrollIntoView();
    }
    document.getElementById('sel_settings_c64').onclick = (e) => select_settings_tab(e, 'c64');
    document.getElementById('sel_settings_emulator').onclick = (e) => select_settings_tab(e, 'emulator');
    show_settings_tab(load_setting('settings_tab', 'c64'));

//------ RetroShell console (modeled after vAmigaWeb / vAmigaNet, touch-enabled)
// NOTE: the key codes below must match the RSKEY enum order of the VirtualC64
// core (RetroShellTypes.h). VirtualC64 has no PAGE_UP / PAGE_DOWN keys.
const RSKEY = {UP:0,DOWN:1,LEFT:2,RIGHT:3,DEL:4,CUT:5,BACKSPACE:6,HOME:7,END:8,TAB:9,RETURN:10,CR:11};
const RSH_SENTINEL = ' ';
let retro_shell_bound = false;
// active console, tracked via MSG_RSH_DEBUGGER: 'commander' or 'debugger'
retro_shell_console_mode = 'commander';

let retro_shell_base_text = '';
let retro_shell_cursor_pos = 0;

function retro_shell_render()
{
    let pre = document.getElementById('retro_shell_textarea');
    if(pre == null) return;
    let text = retro_shell_base_text;
    let i = retro_shell_cursor_pos;
    // rebuild via DOM so text is safely escaped and the cursor is its own span
    // (a real underscore cursor that blinks via CSS without hiding the glyph)
    pre.textContent = '';
    if(i >= 0 && i < text.length && text[i] !== '\n')
    {
        pre.appendChild(document.createTextNode(text.slice(0, i)));
        let cur = document.createElement('span');
        cur.className = 'rsh-cursor';
        cur.textContent = text[i];
        pre.appendChild(cur);
        pre.appendChild(document.createTextNode(text.slice(i + 1)));
    }
    else
    {
        pre.textContent = text;
    }
    pre.scrollTop = pre.scrollHeight;
}

update_retro_shell = function()
{
    if(typeof wasm_retro_shell_get_text === 'undefined')
        return;
    let rel = wasm_retro_shell_get_cursor();
    retro_shell_base_text = wasm_retro_shell_get_text();
    // text() appends a trailing space after the input line, so the cursor cell
    // is at length + rel - 1 (matches the core's cursor, not one cell further)
    let pos = retro_shell_base_text.length + rel - 1;
    if(pos < 0) pos = 0;
    retro_shell_cursor_pos = pos;
    // colorize by active console (tracked via MSG_RSH_DEBUGGER)
    let pre = document.getElementById('retro_shell_textarea');
    if(pre != null)
    {
        pre.setAttribute('data-rsh-mode', retro_shell_console_mode || 'commander');
    }
    retro_shell_render();
}

function retro_shell_focus_input()
{
    let cap = document.getElementById('retro_shell_capture');
    if(cap == null) return;
    cap.value = RSH_SENTINEL;
    cap.focus();
    try { cap.setSelectionRange(RSH_SENTINEL.length, RSH_SENTINEL.length); } catch(e){}
}

function retro_shell_beforeinput(e)
{
    e.preventDefault();
    switch(e.inputType)
    {
        case 'insertText':
        case 'insertFromPaste':
            if(e.data) for(const ch of e.data) wasm_retro_shell_press_key(ch.charCodeAt(0));
            break;
        case 'insertLineBreak':
        case 'insertParagraph':
            wasm_retro_shell_press_special(RSKEY.RETURN, 0);
            break;
        case 'deleteContentBackward':
        case 'deleteWordBackward':
        case 'deleteSoftLineBackward':
            wasm_retro_shell_press_special(RSKEY.BACKSPACE, 0);
            break;
        case 'deleteContentForward':
            wasm_retro_shell_press_special(RSKEY.DEL, 0);
            break;
    }
    update_retro_shell();
}

function retro_shell_keydown(e)
{
    // characters, Enter and Backspace are handled via the beforeinput event
    // so that soft keyboards on iOS/Android work; here we only handle keys
    // that do not emit input events.
    if(e.ctrlKey)
    {
        if(e.key == 'k') wasm_retro_shell_press_special(RSKEY.CUT, 0);
        else if(e.key == 'a') wasm_retro_shell_press_special(RSKEY.HOME, 0);
        else if(e.key == 'e') wasm_retro_shell_press_special(RSKEY.END, 0);
        else return;
        e.preventDefault();
        update_retro_shell();
        return;
    }
    switch(e.key)
    {
        case 'ArrowUp':    wasm_retro_shell_press_special(RSKEY.UP, 0); break;
        case 'ArrowDown':  wasm_retro_shell_press_special(RSKEY.DOWN, 0); break;
        case 'ArrowLeft':  wasm_retro_shell_press_special(RSKEY.LEFT, 0); break;
        case 'ArrowRight': wasm_retro_shell_press_special(RSKEY.RIGHT, 0); break;
        case 'Home':       wasm_retro_shell_press_special(RSKEY.HOME, 0); break;
        case 'End':        wasm_retro_shell_press_special(RSKEY.END, 0); break;
        case 'Delete':     wasm_retro_shell_press_special(RSKEY.DEL, 0); break;
        case 'Tab':        wasm_retro_shell_press_special(RSKEY.TAB, e.shiftKey ? 1 : 0); break;
        // physical keyboards report these reliably; preventDefault below stops
        // the follow-up beforeinput event, so there is no double input. Soft
        // keyboards report key === 'Unidentified' here and fall through to the
        // beforeinput handler instead.
        case 'Enter':      wasm_retro_shell_press_special(RSKEY.RETURN, e.shiftKey ? 1 : 0); break;
        case 'Backspace':  wasm_retro_shell_press_special(RSKEY.BACKSPACE, 0); break;
        default:
            // physical keyboards deliver printable characters reliably here as a
            // single-character e.key; handle them directly and preventDefault
            // below so the follow-up beforeinput does not double-insert. Soft
            // keyboards report key === 'Unidentified' (length > 1) and fall
            // through to the beforeinput handler instead.
            if(e.key && e.key.length === 1 && !e.metaKey && !e.altKey) {
                wasm_retro_shell_press_key(e.key.charCodeAt(0));
                break;
            }
            return; // let beforeinput handle it (soft keyboards, IME, ...)
    }
    e.preventDefault();
    update_retro_shell();
}

function retro_shell_button_action(a)
{
    switch(a)
    {
        case 'up':        wasm_retro_shell_press_special(RSKEY.UP, 0); break;
        case 'down':      wasm_retro_shell_press_special(RSKEY.DOWN, 0); break;
        case 'left':      wasm_retro_shell_press_special(RSKEY.LEFT, 0); break;
        case 'right':     wasm_retro_shell_press_special(RSKEY.RIGHT, 0); break;
        case 'home':      wasm_retro_shell_press_special(RSKEY.HOME, 0); break;
        case 'end':       wasm_retro_shell_press_special(RSKEY.END, 0); break;
        case 'tab':       wasm_retro_shell_press_special(RSKEY.TAB, 0); break;
        case 'backspace': wasm_retro_shell_press_special(RSKEY.BACKSPACE, 0); break;
        case 'clear':
            // discard the current input line, then run the 'clear' command
            wasm_retro_shell_press_special(RSKEY.CR, 0);
            for(const ch of 'clear') wasm_retro_shell_press_key(ch.charCodeAt(0));
            wasm_retro_shell_press_special(RSKEY.RETURN, 0);
            break;
        case 'return':    wasm_retro_shell_press_special(RSKEY.RETURN, 0); break;
    }
    update_retro_shell();
    retro_shell_focus_input();
}

function retro_shell_bind()
{
    if(retro_shell_bound) return;
    let cap = document.getElementById('retro_shell_capture');
    let disp = document.getElementById('retro_shell_textarea');
    if(cap == null || disp == null) return;
    cap.addEventListener('beforeinput', retro_shell_beforeinput);
    cap.addEventListener('keydown', retro_shell_keydown);
    // restore the sentinel char so backspace keeps firing on empty input
    cap.addEventListener('input', function() {
        if(cap.value !== RSH_SENTINEL) {
            cap.value = RSH_SENTINEL;
            try { cap.setSelectionRange(RSH_SENTINEL.length, RSH_SENTINEL.length); } catch(e){}
        }
    });
    // tapping the output summons the soft keyboard by focusing the capture field
    disp.addEventListener('click', retro_shell_focus_input);
    document.querySelectorAll('#retro_shell_buttons [data-rsh]').forEach(function(btn) {
        // press/release animation (same as the on-screen action buttons)
        btn.addEventListener('pointerdown', function(e) {
            e.preventDefault(); // keep focus on the capture field
            btn.setAttribute('key-state', 'pressed');
        });
        let release = function() { btn.setAttribute('key-state', ''); };
        btn.addEventListener('pointerup', release);
        btn.addEventListener('pointerleave', release);
        btn.addEventListener('pointercancel', release);
        btn.addEventListener('click', function() { retro_shell_button_action(btn.getAttribute('data-rsh')); });
    });
    retro_shell_bound = true;
}

// prevent the iOS/iPadOS page rubber-band from dragging the whole overlay up
// and down; allow native scrolling only inside the console output and only
// when it actually overflows
function retro_shell_touchmove(e)
{
    let pre = document.getElementById('retro_shell_textarea');
    if(pre && pre.contains(e.target) && pre.scrollHeight > pre.clientHeight) return;
    e.preventDefault();
}

add_click("button_retro_shell", function() {
    $('#modal_retro_shell').modal('toggle');
});

$('#modal_retro_shell').on('shown.bs.modal', function() {
    document.body.classList.add('retro-shell-open');
    // this overlay is chrome-less and meant to coexist with the top navbar, so
    // disable Bootstrap's focus trap; otherwise it steals focus back from the
    // navbar's native <select> port pickers and their dropdown never opens
    $(document).off('focusin.bs.modal');
    let m = document.getElementById('modal_retro_shell');
    if(m) m.addEventListener('touchmove', retro_shell_touchmove, {passive:false});
    retro_shell_bind();
    retro_shell_focus_input();
    update_retro_shell();
});

$('#modal_retro_shell').on('hidden.bs.modal', function() {
    document.body.classList.remove('retro-shell-open');
    let m = document.getElementById('modal_retro_shell');
    if(m) m.removeEventListener('touchmove', retro_shell_touchmove, {passive:false});
});

    $('#modal_settings').on('show.bs.modal', function() 
    {    
        show_drive_config();

        for(var dn=8; dn<=9; dn++)
        {
            if(wasm_has_disk("drive"+dn))
            {
                $("#button_eject_drive"+dn).show();
            }
            else
            {
                $("#button_eject_drive"+dn).hide();
            }
            $('#button_eject_drive'+dn).click(function() 
            {
                wasm_eject_disk("drive"+this.id.at(-1));
                $("#button_eject_drive"+this.id.at(-1)).hide();
            });
        }

        try
        {
            show_browser_storage_info();
        } catch(e){
            console.error(e);
        }  
    });

  show_browser_storage_info = async function() {
        async function isStoragePersisted() {
            return await navigator.storage && navigator.storage.persisted &&
            navigator.storage.persisted();
        }
        if(navigator.storage && navigator.storage.persist && !await navigator.storage.persisted())
            await navigator.storage.persist();

        let quota_display = "";
        if (navigator.storage && navigator.storage.estimate) {
            const estimation = await navigator.storage.estimate();
            quota_display = `
            app storage:<br>
            <div class="vbk_choice_text" style="display:flex;gap:20px;margin-left:10px;margin-top:5px">
            <span>quota ${Math.round(estimation.quota/1024/1024)}MB</span>
            <span>used ${Math.round(estimation.usage/1024/1024)}MB</span> 
            <span>free ${Math.round((estimation.quota - estimation.usage)/1024/1024)}MB</span>
            </div>            
            ` ;
        }

  

        $("#storage_info").html(
            `
            ${quota_display}

            <div style="margin-left: 13px;margin-top:4px">persistent storage 
            ${await isStoragePersisted() ? 
                "enabled. data won't be cleared automatically." : 
                "disabled. data may be cleared automatically if storage is low."
            }
            </div>     
            `
        );

    }


//----
    symbolic_mapping_switch = $('#symbolic_mapping_switch');
    use_symbolic_map=load_setting('use_symbolic_map', true);
    symbolic_mapping_switch.prop('checked', use_symbolic_map);
    symbolic_mapping_switch.change( function() {
        use_symbolic_map=this.checked;
        save_setting('use_symbolic_map', use_symbolic_map);
    });

//------ RetroShell enabled (shows/hides the top-bar icon)
    retro_shell_enabled_switch = $('#retro_shell_enabled_switch');
    set_retro_shell_enabled = function(value){
        if(value)
        {
            $('#button_retro_shell').show();
            $('#retro_shell_enabled_help').text('The RetroShell icon is now shown in the menu bar. Open RetroShell to debug, explore the c64 chipset, tweak settings, and more.');
        }
        else
        {
            $('#button_retro_shell').hide();
            $('#retro_shell_enabled_help').text('The RetroShell icon is hidden from the menu bar.');
        }
        retro_shell_enabled_switch.prop('checked', value);
    }
    set_retro_shell_enabled(load_setting('retro_shell_enabled', false));
    retro_shell_enabled_switch.change( function() {
        save_setting('retro_shell_enabled', this.checked);
        set_retro_shell_enabled(this.checked);
    });

//----
    auto_selecting_app_title_switch = $('#auto_selecting_app_title_switch');
    auto_selecting_app_title=load_setting('auto_selecting_app_title', true);
    auto_selecting_app_title_switch.prop('checked', auto_selecting_app_title);
    auto_selecting_help = ()=>{
        if(auto_selecting_app_title)
            {
                $("#auto_select_on_help").show();
                $("#auto_select_off_help").hide();
            }
            else
            {
                $("#auto_select_on_help").hide();
                $("#auto_select_off_help").show();
            }    
    }
    auto_selecting_help();


    auto_selecting_app_title_switch.change( function() {
        auto_selecting_app_title=this.checked;
        save_setting('auto_selecting_app_title', auto_selecting_app_title);
        auto_selecting_help();
    });
//----
    movable_action_buttons_in_settings_switch = $('#movable_action_buttons_in_settings_switch');
    movable_action_buttons=load_setting('movable_action_buttons', true);

    movable_action_buttons_in_settings_switch.prop('checked', movable_action_buttons);
    movable_action_buttons_in_settings_switch.change( function() {
        movable_action_buttons=this.checked;
        install_custom_keys();
        save_setting('movable_action_buttons', movable_action_buttons);
        $('#move_action_buttons_switch').prop('checked',movable_action_buttons);
        set_move_action_buttons_label();
    });

    $('#move_action_buttons_switch').prop('checked',movable_action_buttons);

    let set_move_action_buttons_label=()=>{
        $('#move_action_buttons_label').html(
            movable_action_buttons ? 
            `Once created, you can <span>move any 'action button' by dragging</span>… A <span>long press will enter 'edit mode'</span>… While 'moveable action buttons' is switched on, <span>scripts can not detect release</span> state (to allow this, you must disable the long press gesture by turning 'moveable action buttons' off)`
            :
            `All <span>'action button' positions are now locked</span>… <span>scripts are able to trigger actions when the button is released</span>… <span>long press edit mode is disabled</span> (instead use the <span>+</span> from the top menu bar and choose any buttons from the list to edit)`
        );
        $('#move_action_buttons_label_settings').html(
            movable_action_buttons ? 
            `long press action button to enter edit mode. movable by dragging. action scripts are unable to detect buttons release state.`
            :
            `action button positions locked. action scripts can detect release state. Long press edit gesture disabled, use <span>+</span> from the top menu bar and choose any buttons from list to edit`
        );
    }
    set_move_action_buttons_label();
    $('#move_action_buttons_switch').change( 
        ()=>{
                movable_action_buttons=!movable_action_buttons;
                set_move_action_buttons_label();
                install_custom_keys();
                movable_action_buttons_in_settings_switch.prop('checked', movable_action_buttons);
                save_setting('movable_action_buttons', movable_action_buttons);
            }
    ); 


//----

  let set_vbk_choice = function (choice) {
        $(`#button_vbk_touch`).text('keycap touch behaviour='+choice);
        current_vbk_touch=choice;
        save_setting("vbk_touch",choice);   

        for(el of document.querySelectorAll(".vbk_choice_text"))
        {
            el.style.display="none";
        }
        document.getElementById(choice.replace(" ","_").replace(" ","_")+"_text").style.display="inherit";
    }
    current_vbk_touch=load_setting("vbk_touch", "mix of both");
    set_vbk_choice(current_vbk_touch);

    $(`#choose_vbk_touch a`).click(function () 
    {
        let choice=$(this).text();
        set_vbk_choice(choice);
        $("#modal_settings").focus();
    });
//---
let set_vjoy_choice = function (choice) {
    $(`#button_vjoy_touch`).text('positioning='+choice);
    current_vjoy_touch=choice;
    
    let need_re_register=false;
    if(v_joystick != null)
    {
        need_re_register=true;
        unregister_v_joystick()
    }

    if(v_joystick != null)
    {
        v_joystick._stationaryBase=false;    
    }
    if(choice == "base moves")
    {
        stationaryBase = false;
        fixed_touch_joystick_base=false;
    }
    else if(choice == "base fixed on first touch")
    {
        stationaryBase = false;
        fixed_touch_joystick_base=true;
    }
    else if(choice.startsWith("stationary"))
    {
        stationaryBase = true;
        fixed_touch_joystick_base=true;
    }
    if(need_re_register)
    {
        register_v_joystick()
    }

    save_setting("vjoy_touch",choice);   

    for(el of document.querySelectorAll(".vjoy_choice_text"))
    {
        el.style.display="none";
    }
    let text_label=document.getElementById(choice.replaceAll(" ","_")+"_text");
    if(text_label !== null)
    {
        text_label.style.display="inherit";
    }
}
current_vjoy_touch=load_setting("vjoy_touch", "base moves");
set_vjoy_choice(current_vjoy_touch);

$(`#choose_vjoy_touch a`).click(function () 
{
    let choice=$(this).text();
    set_vjoy_choice(choice);
    $("#modal_settings").focus();
});
//---
set_vjoy_dead_zone(load_setting('vjoy_dead_zone', 14));
function set_vjoy_dead_zone(vjoy_dead_zone) {
    rest_zone=vjoy_dead_zone;
    $("#button_vjoy_dead_zone").text(`virtual joysticks dead zone=${vjoy_dead_zone}`);
}
$('#choose_vjoy_dead_zone a').click(function () 
{
    var vjoy_dead_zone=$(this).text();
    set_vjoy_dead_zone(vjoy_dead_zone);
    save_setting('vjoy_dead_zone',vjoy_dead_zone);
    $("#modal_settings").focus();
});

//--
set_keycap_size(load_setting('keycap_size', '1.00'));
function set_keycap_size(keycap_size) {
    document.querySelector(':root').style.setProperty('--keycap_zoom', keycap_size);
    $("#button_keycap_size").text(`keycap size=${keycap_size}`);
}
$('#choose_keycap_size a').click(function () 
{
    var keycap_size=$(this).text();
    set_keycap_size(keycap_size);
    save_setting('keycap_size',keycap_size);
    $("#modal_settings").focus();
});
//--
set_keyboard_bottom_margin(load_setting('keyboard_bottom_margin_', 'auto'));
function set_keyboard_bottom_margin(keyboard_bottom_margin) {
    document.querySelector(':root').style.
        setProperty('--keyboard_bottom_margin', 
            keyboard_bottom_margin==='auto' ? 'env(safe-area-inset-bottom)':keyboard_bottom_margin);
    $("#button_keyboard_bottom_margin").text(`keyboard bottom margin=${keyboard_bottom_margin}`);
}
$('#choose_keyboard_bottom_margin a').click(function () 
{
    var keyboard_bottom_margin=$(this).text();
    set_keyboard_bottom_margin(keyboard_bottom_margin);
    save_setting('keyboard_bottom_margin_',keyboard_bottom_margin);
    $("#modal_settings").focus();
});
//----
set_keyboard_sound_volume(load_setting('keyboard_sound_volume', '50'));
function set_keyboard_sound_volume(volumne) {
    keyboard_sound_volume = 0.01 * volumne;
    $("#button_keyboard_sound_volume").text(`key press sound volume=${volumne}%`);
}
$('#choose_keyboard_sound_volume a').click(function () 
{
    var sound_volume=$(this).text();
    set_keyboard_sound_volume(sound_volume);
    save_setting('keyboard_sound_volume',sound_volume);
    $("#modal_settings").focus();
});
//----
set_keyboard_transparency(load_setting('keyboard_transparency', '0'));
function set_keyboard_transparency(value) {
    document.querySelector(':root').style.setProperty('--keyboard_opacity', `${100-value}%`);
    $("#button_keyboard_transparency").text(`keyboard transparency=${value}%`);
}
$('#choose_keyboard_transparency a').click(function () 
{
    let val=$(this).text();
    set_keyboard_transparency(val);
    save_setting('keyboard_transparency',val);
    $("#modal_settings").focus();
});
//---
key_haptic_feedback_switch = $('#key_haptic_feedback');
set_key_haptic_feedback = function(value){
    if ('vibrate' in navigator) {
        key_haptic_feedback = value;
        $('#key_haptic_feedback').prop('checked', value);
    } else {
        key_haptic_feedback=false;
        key_haptic_feedback_switch.prop('disabled', true);
    }
}

set_key_haptic_feedback(load_setting('key_haptic_feedback', true));
key_haptic_feedback_switch.change( function() {
    save_setting('key_haptic_feedback', this.checked);
    set_key_haptic_feedback(this.checked);
});

//--
let set_csdb_count = function (choice) {
    $(`#button_csdb_count`).text('each chart category shows = '+choice);
    current_csdb_count=choice;
    get_data_collector("csdb").loaded_feeds=null; //reset feed cache
    save_setting("csdb_count",choice);   
}
current_csdb_count=load_setting("csdb_count", "25");
set_csdb_count(current_csdb_count);

$(`#choose_csdb_count a`).click(function () 
{
    let choice=$(this).text();
    set_csdb_count(choice);
    $("#modal_settings").focus();
});


//----
    webgl_switch = $('#webgl_switch');
    var use_webgl=load_setting('use_webgl', false);
    webgl_switch.prop('checked', use_webgl);
    if(use_webgl)
    {
            wasm_create_renderer("webgl");
    }
    else
    {
            wasm_create_renderer("2d");
    }

    webgl_switch.change( function() {
        save_setting('use_webgl', this.checked);
    });
//----
    warp_switch = $('#warp_switch');
    var use_warp=load_setting('use_warp', false);
    warp_switch.prop('checked', use_warp);
    wasm_set_warp(use_warp ? 1:0);
    warp_switch.change( function() {
        wasm_set_warp(this.checked ? 1:0);
        save_setting('use_warp', this.checked);
    });

//----------

    pixel_art_switch = $('#pixel_art_switch');
    set_pixel_art = function(value){
        if(value)
        {
            $("#canvas").addClass("pixel_art");
        }
        else
        {
            $("#canvas").removeClass("pixel_art");
        }
        $('#pixel_art_switch').prop('checked', value);
    }    
    set_pixel_art(load_setting('pixel_art', true));
    pixel_art_switch.change( function() {
        pixel_art=this.checked;
        save_setting('pixel_art', this.checked);
        set_pixel_art(this.checked);
    });
//--------

borderless_switch = $('#borderless_switch');
var use_borderless=load_setting('borderless', false);
borderless_switch.prop('checked', use_borderless);
wasm_set_borderless(use_borderless);
borderless_switch.change( function() {
    wasm_set_borderless(this.checked);
    save_setting('borderless', this.checked);
});

//------


drive_power_save_switch = $('#OPT_DRV_POWER_SAVE');
var use_drive_power_save=load_setting('OPT_DRV_POWER_SAVE', true);
drive_power_save_switch.prop('checked', use_drive_power_save);
wasm_configure('OPT_DRV_POWER_SAVE',use_drive_power_save);
drive_power_save_switch.change( function() {
    wasm_configure('OPT_DRV_POWER_SAVE',this.checked);
    save_setting('OPT_DRV_POWER_SAVE', this.checked);
});



vic_power_save_switch = $('#OPT_VIC_POWER_SAVE');
var use_vic_power_save=load_setting('OPT_VIC_POWER_SAVE', true);
vic_power_save_switch.prop('checked', use_vic_power_save);
wasm_configure('OPT_VIC_POWER_SAVE',use_vic_power_save);
vic_power_save_switch.change( function() {
    wasm_configure('OPT_VIC_POWER_SAVE',this.checked);
    save_setting('OPT_VIC_POWER_SAVE', this.checked);
});

sid_power_save_switch = $('#OPT_SID_POWER_SAVE');
var use_sid_power_save=load_setting('OPT_SID_POWER_SAVE', true);
sid_power_save_switch.prop('checked', use_sid_power_save);
wasm_configure('OPT_SID_POWER_SAVE',use_sid_power_save);
sid_power_save_switch.change( function() {
    wasm_configure('OPT_SID_POWER_SAVE',this.checked);
    save_setting('OPT_SID_POWER_SAVE', this.checked);
});



//------

auto_snapshot_switch = $('#auto_snapshot_switch');
var take_auto_snapshots=load_setting('auto_snapshot_switch', false);
auto_snapshot_switch.prop('checked', take_auto_snapshots);
set_take_auto_snapshots(take_auto_snapshots ? 1:0);
auto_snapshot_switch.change( function() {
    set_take_auto_snapshots(this.checked ? 1:0);
    save_setting('auto_snapshot_switch', this.checked);
});

//------

wide_screen_switch = $('#wide_screen_switch');
use_wide_screen=load_setting('widescreen', false);
wide_screen_switch.prop('checked', use_wide_screen);
wide_screen_switch.change( function() {
    use_wide_screen  = this.checked;
    save_setting('widescreen', this.checked);
    scaleVMCanvas();
});
//------
  // create a reference for the wake lock
wakeLock = null;


check_wake_lock = async () => {
    if(is_running())
    {
        if(wakeLock != null)
        {
//            alert("req");
            requestWakeLock();
        }
    }
    else
    {
        if(wakeLock != null)
        {
//            alert("release");
            wakeLock.release();
        }
    }
}

// create an async function to request a wake lock
requestWakeLock = async () => {
    try {
      wakeLock = await navigator.wakeLock.request('screen');

      // change up our interface to reflect wake lock active
      $("#wake_lock_status").text("(wake lock active, app will stay awake, no auto off)");
      wake_lock_switch.prop('checked', true);

      // listen for our release event
      wakeLock.onrelease = function(ev) {
        console.log(ev);
      }
      wakeLock.addEventListener('release', () => {
        // if wake lock is released alter the button accordingly
        if(wakeLock==null)
            $("#wake_lock_status").text(`(no wake lock, system will probably auto off and sleep after a while)`);
        else
            $("#wake_lock_status").text(`(wake lock released while pausing, system will probably auto off and sleep after a while)`);
        wake_lock_switch.prop('checked', false);

      });
    } catch (err) {
      // if wake lock request fails - usually system related, such as battery
      $("#wake_lock_status").text(`(no wake lock, system will probably auto off and sleep after a while). ${err.name}, ${err.message}`);
      wake_lock_switch.prop('checked', false);
      console.error(err);
//      alert(`error while requesting wakelock: ${err.name}, ${err.message}`);
    }
}

set_wake_lock = (use_wake_lock)=>{
    if (! ('wakeLock' in navigator)) {
        wake_lock_switch.prop('disabled', true);
        $("#wake_lock_status").text("(wake lock is not supported on this browser, your system will decide when it turns your device off)");
        return;
    }
    
    //already in the desired state
    if(use_wake_lock && wakeLock && !wakeLock.released)
        return;
    
    //release older wakelock 
    if(wakeLock && !wakeLock.released)
    {
        let current_wakelock=wakeLock;
        current_wakelock.release();
    }
    wakeLock = null;

    if(use_wake_lock)
    {
        requestWakeLock();
    }
}


wake_lock_switch = $('#wake_lock_switch');
use_wake_lock=load_setting('wake_lock', false);
wake_lock_switch.change( function() {
    use_wake_lock  = this.checked;
    set_wake_lock(use_wake_lock);
    save_setting('wake_lock', use_wake_lock);
});
//---
fullscreen_switch = $('#button_fullscreen');
if(document.fullscreenEnabled)
{
    fullscreen_switch.show();
    svg_fs_on=`<path d="M1.5 1a.5.5 0 0 0-.5.5v4a.5.5 0 0 1-1 0v-4A1.5 1.5 0 0 1 1.5 0h4a.5.5 0 0 1 0 1h-4zM10 .5a.5.5 0 0 1 .5-.5h4A1.5 1.5 0 0 1 16 1.5v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 1-.5-.5zM.5 10a.5.5 0 0 1 .5.5v4a.5.5 0 0 0 .5.5h4a.5.5 0 0 1 0 1h-4A1.5 1.5 0 0 1 0 14.5v-4a.5.5 0 0 1 .5-.5zm15 0a.5.5 0 0 1 .5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a.5.5 0 0 1 0-1h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 1 .5-.5z"/>`;
    $('#svg_fullscreen').html(svg_fs_on);

    addEventListener("fullscreenchange", () => {
        $('#svg_fullscreen').html(
            document.fullscreenElement?
            `<path d="M5.5 0a.5.5 0 0 1 .5.5v4A1.5 1.5 0 0 1 4.5 6h-4a.5.5 0 0 1 0-1h4a.5.5 0 0 0 .5-.5v-4a.5.5 0 0 1 .5-.5zm5 0a.5.5 0 0 1 .5.5v4a.5.5 0 0 0 .5.5h4a.5.5 0 0 1 0 1h-4A1.5 1.5 0 0 1 10 4.5v-4a.5.5 0 0 1 .5-.5zM0 10.5a.5.5 0 0 1 .5-.5h4A1.5 1.5 0 0 1 6 11.5v4a.5.5 0 0 1-1 0v-4a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 1-.5-.5zm10 1a1.5 1.5 0 0 1 1.5-1.5h4a.5.5 0 0 1 0 1h-4a.5.5 0 0 0-.5.5v4a.5.5 0 0 1-1 0v-4z"/>`:
            svg_fs_on
        );
        $('#svg_fullscreen').attr("data-original-title",
            document.fullscreenElement? "exit fullscreen":"fullscreen"
        );
    });

    add_click("button_fullscreen",()=>{	
        if(!document.fullscreenElement)
            document.documentElement.requestFullscreen({navigationUI: "hide"});
        else
            document.exitFullscreen();            
    });
}
else
{
    fullscreen_switch.hide();
}
//------

$('.layer').change( function(event) {
    //recompute stencil cut out layer value
    const layers={
        sprite0: 0x01,
        sprite1: 0x02,
        sprite2: 0x04,
        sprite3: 0x08,
        sprite4: 0x10,
        sprite5: 0x20,
        sprite6: 0x40,
        sprite7: 0x80,        
    };
    const GLOBAL_SPRITE_BIT= 0x1100;

    var layer_value = 0;
    for(var layer_id in layers)
    {
        if(document.getElementById(layer_id).checked)
        {
            layer_value |= layers[layer_id];
        }
    }
    if((layer_value & 0xff) != 0)
    {
        layer_value |= GLOBAL_SPRITE_BIT;
    }

    wasm_cut_layers( layer_value );
});

//------
    load_console=function () { var script = document.createElement('script'); script.src="js/eruda.js"; document.body.appendChild(script); script.onload = function () { eruda.init(
    {
        defaults: {
            displaySize: 50,
            transparency: 0.9,
            theme: load_setting('dark_switch', true) ? 'dark':'light'
        }
        }) } 
    }

    live_debug_output=load_setting('live_debug_output', false);
    wasm_configure("log_on", live_debug_output.toString());
    $("#cb_debug_output").prop('checked', live_debug_output);
    if(live_debug_output)
    {
        load_console();
     //   $("#output_row").show(); 
        $("#output_row").hide(); 
    }
    else
    {
//        eruda.destroy();
        $("#output_row").hide(); 
    }

    $("#cb_debug_output").change( function() {
        live_debug_output=this.checked;
        wasm_configure("log_on",live_debug_output.toString());
        save_setting('live_debug_output', this.checked);
        if(this.checked)
        {
           load_console();
           //$("#output_row").show();
        }
        else
        {
           eruda.destroy();
        //    $("#output_row").hide();
        }
        $("#output_row").hide();
    });
//---    
    $('#modal_reset').keydown(event => {
        if(event.key === "Enter")
        {
            $( "#button_reset_confirmed" ).click();                        
        }
        return true;
    }
    );
    add_click('button_reset',function() {
        if(Module._wasm_expansion_port_info()) $("#button_detach_cartridge").show();
        else $("#button_detach_cartridge").hide();
        $("#modal_reset").modal('show');
    });
    document.getElementById('button_soft_reset_confirmed').onclick = function() {
        Module._wasm_soft_reset();
        reset_keyboard();

        if(!is_running())
        {
            app.button_run_click();
        }
        $("#modal_reset").modal('hide').blur();
    }
    document.getElementById('button_reset_confirmed').onclick = function() {
        Module._wasm_hard_reset();
        reset_keyboard();

        if(!is_running())
        {
            app.button_run_click();
        }
        $("#modal_reset").modal('hide').blur();
    }
    document.getElementById('button_detach_cartridge').onclick = function() {
        Module._wasm_detach_cartridge();
        reset_keyboard();

        if(!is_running())
        {
            app.button_run_click();
        }
        $("#modal_reset").modal('hide').blur();
    }
//---
    running=true;
    emulator_currently_runs=false;
    add_click("button_run", function() {
        hide_all_tooltips();
        if(running)
        {        
            wasm_halt();
            running = false;
            //set run icon
            $('#button_run').html(`<svg class="bi bi-play-fill" width="1.6em" height="auto" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M11.596 8.697l-6.363 3.692c-.54.313-1.233-.066-1.233-.697V4.308c0-.63.692-1.01 1.233-.696l6.363 3.692a.802.802 0 0 1 0 1.393z"/>
          </svg>`).parent().attr("title", "run").attr("data-original-title", "run");
        }
        else
        {
            //set pause icon
            $('#button_run').html(`<svg class="bi bi-pause-fill" width="1.6em" height="auto" viewBox="0 0 16 16" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
            <path d="M5.5 3.5A1.5 1.5 0 0 1 7 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5zm5 0A1.5 1.5 0 0 1 12 5v6a1.5 1.5 0 0 1-3 0V5a1.5 1.5 0 0 1 1.5-1.5z"/>
          </svg>`).parent().attr("title", "pause").attr("data-original-title", "pause");

            //have to catch an intentional "unwind" exception here, which is thrown
            //by emscripten_set_main_loop() after emscripten_cancel_main_loop();
            //to simulate infinity gamelloop see emscripten API for more info ... 
            try{wasm_run();} catch(e) {}
            running = true;

        }
        check_wake_lock(); 
        //document.getElementById('canvas').focus();
    });

    add_click("button_ff",()=> {
        action('toggle_warp'); 
        hide_all_tooltips();
    });

    $('#modal_file_slot').on('hidden.bs.modal', function () {
        $("#filedialog").val(''); //clear file slot after file has been loaded
    });

    $( "#modal_file_slot" ).keydown(event => {
            if(event.key === "Enter" && $("#button_insert_file").attr("disabled")!=true)
            {
                //insert_file();
                prompt_for_drive();
                // $( "#button_insert_file" ).click();                        
            }
            return false;
        }
    );

    reset_before_load=false;
    insert_file = function(drive=0) 
    {   
        selected_drive=drive;
        last_selected_drive=drive;
        if($('#div_zip_content').is(':visible'))
        {
            configure_file_dialog(reset_before_load);
            return;
        }
        
        do_auto_load = $("#auto_load").prop('checked')
        do_auto_run =  $("#auto_run").prop('checked');
        do_auto_press_play= $("#auto_press_play").prop('checked');
        reset_before_load = $("#auto_reset").prop('checked');

        $('#modal_file_slot').modal('hide');

        var execute_load = async function(drive){
            var filetype = wasm_loadfile(file_slot_file_name, file_slot_file, file_slot_file.byteLength, drive);

            // Update current_side based on the mounted file
            current_side = get_side_number(file_slot_file_name);

            if(auto_selecting_app_title)
            {
                //if it is a disk from a multi disk zip file, apptitle should be the name of the zip file only
                //instead of disk1, disk2, etc....
                if(last_zip_archive_name !== null)
                {
                    global_apptitle = last_zip_archive_name;
                }
                else
                {
                    global_apptitle = file_slot_file_name;
                }

                get_custom_buttons(global_apptitle, 
                    function(the_buttons) {
                        custom_keys = the_buttons;
                        for(let param_button of call_param_buttons)
                        {
                            custom_keys.push(param_button);
                        }
                        install_custom_keys();
                    }
                );
            }
            if(call_param_dialog_on_disk == false)
            {//loading is probably done by scripting
            }
            else if(do_auto_load)
            {
                if(file_slot_file_name.endsWith('.tap'))
                {
                    //shift + runStop
                    wasm_auto_type("\nload\n");
                    //action("'Enter=>30ms=>shiftrunstop'");
                    //emit_string(['Enter','ShiftRunStop']);
                    
                    if(do_auto_press_play)
                    {
                        //press play on tape shortly after emitting load command
                        setTimeout(function() {wasm_press_play(); },650);
                    }
/*                  https://github.com/vc64web/virtualc64web/issues/79  
                    if(do_auto_run)
                    {
                        fire_when_no_more_message("MSG_VC1530_PROGRESS",function() {
                            emit_string(['Enter','r','u','n','Enter']);
                        });
                    }
*/
                }
                else
                {                    
                    wasm_auto_type(`load"*",${last_selected_drive==0?8:last_selected_drive},1:\n`);
                    if(do_auto_run)
                    {
                        await disk_loading_finished();
                        wasm_auto_type("\nrun:\n");    
                    }
                }
            }
            else if(do_auto_run)
            {
                wasm_auto_type("\nrun:\n");
            }
            if(file_slot_file_name.endsWith('.vc64'))
            {
                app.button_run_click();
                if(!is_running())
                {
                    app.button_run_click();
                }    
            }
        };

        if(!is_running())
        {
            app.button_run_click();
        }
        let kernal_rom=JSON.parse(wasm_rom_info()).kernal;
        var faster_open_roms_installed = kernal_rom.startsWith("M.E.G.A") || kernal_rom.startsWith("Patched");
        
        //the roms differ from cold-start to ready prompt, orig-roms 3300ms and open-roms 250ms   
        var time_since_start=wasm_get_cpu_cycles();
        var time_coldstart_to_ready_prompt = faster_open_roms_installed ? 500000:2700000;
 
        if(reset_before_load == false)
        {
            if(time_since_start>time_coldstart_to_ready_prompt)
            {
//                console.log("direct cycles now ="+time_since_start+ " time_coldstart_to_ready_prompt"+time_coldstart_to_ready_prompt);
                execute_load(drive);
            }
            else
            {
//                 console.log("not direct cycles now ="+time_since_start+ " time_coldstart_to_ready_prompt"+time_coldstart_to_ready_prompt);

                var intervall_id = setInterval(() => {  
                    var cycles_now= wasm_get_cpu_cycles();
//                    console.log("cycles now ="+cycles_now+ " time_coldstart_to_ready_prompt"+time_coldstart_to_ready_prompt);

                    if(cycles_now > time_coldstart_to_ready_prompt)
                    {
                        clearInterval(intervall_id);
                        execute_load(drive);
                    }
                }, 50);
            }
        }
        else
        {
            //$('#alert_reset').show();
            wasm_reset();
            reset_keyboard();

            var intervall_id = setInterval(() => {  
                var cycles_now= wasm_get_cpu_cycles();
//                console.log("cycles now ="+cycles_now+ " time_coldstart_to_ready_prompt"+time_coldstart_to_ready_prompt+ "  id="+intervall_id);
                if(cycles_now > time_coldstart_to_ready_prompt)
                {
                    clearInterval(intervall_id);
                    execute_load(drive);
            //        $('#alert_reset').hide();
                    reset_before_load=false;
                }
            }, 50);
        }
        selected_drive=0;//reset selected drive after load
    }
    
    document.querySelector("#button_insert_file").addEventListener("click",
        (event)=>{event.stopPropagation(); prompt_for_drive();}
    )
    //$("#button_insert_file").click(insert_file);
    
    $('#modal_take_snapshot').on('hidden.bs.modal', function () {
        if(is_running())
        {
            setTimeout(function(){try{wasm_run();} catch(e) {}},200);
        }
    }).keydown(event => {
            if(event.key === "Enter")
            {
                $( "#button_save_snapshot" ).click();                        
            }
            return true;
        }
    );
   
    add_click('button_take_snapshot',function() 
    {       
        wasm_halt();
        $("#modal_take_snapshot").modal('show');
        $("#input_app_title").val(global_apptitle);
        $("#input_app_title").focus();


        if(wasm_has_disk("drive8"))
        {
            $("#button_export_disk8").show();
        }
        else
        {
            $("#button_export_disk8").hide();
        }
        if(wasm_has_disk("drive9"))
        {
            $("#button_export_disk9").show();
        }
        else
        {
            $("#button_export_disk9").hide();
        }        
    });

    let export_disk_in_drive = function(drive) 
    {
        let d64_json = wasm_export_disk(drive);
        let d64_obj = JSON.parse(d64_json);
        let d64_buffer = new Uint8Array(Module.HEAPU8.buffer, d64_obj.address, d64_obj.size);
        let filebuffer = d64_buffer.slice(0,d64_obj.size);
        let blob_data = new Blob([filebuffer], {type: 'application/octet-binary'});
        Module._wasm_delete_disk();
        
        const url = window.URL.createObjectURL(blob_data);
        const a = document.createElement('a');
        a.style.display = 'none';
        a.href = url;

        let app_name = $("#input_app_title").val();
        let extension_pos = app_name.indexOf(".");
        if(extension_pos >=0)
        {
            app_name = app_name.substring(0,extension_pos);
        }
        a.download = app_name+'.d64';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
    }
    $('#button_export_disk8').click(()=>export_disk_in_drive(8));
    $('#button_export_disk9').click(()=>export_disk_in_drive(9));

    $('#button_save_snapshot').click(function() 
    {       
        let app_name = $("#input_app_title").val();
        var snapshot_json= wasm_take_user_snapshot();
        var snap_obj = JSON.parse(snapshot_json);
        var snapshot_buffer = new Uint8Array(Module.HEAPU8.buffer, snap_obj.address, snap_obj.size);
   
        //snapshot_buffer is only a typed array view therefore slice, which creates a new array with byteposition 0 ...
        save_snapshot(app_name, snapshot_buffer.slice(0,snap_obj.size));
   
        $("#modal_take_snapshot").modal('hide');
        //document.getElementById('canvas').focus();
    });

    $('#modal_settings').on('show.bs.modal', function() 
    {    
        let traits = JSON.parse(wasm_rom_info());
        if(traits.crt.startsWith("REU"))
        {
            let mem=traits.crt.replace("REU","")/1024;
            mem = mem<1024 ? `${mem} KB`:`${mem/1024} MB` ;
            $("#button_expansion_ram").text("RAM expansion = REU "+mem);
        }
        else if(traits.crt.startsWith("GeoRam"))
        {
          let mem=traits.crt.replace("GeoRam","")/1024;
          mem = mem<1024 ? `${mem} KB`:`${mem/1024} MB` ;
          $("#button_expansion_ram").text("RAM expansion = GeoRAM "+mem);
        }
        else
        {
            $("#button_expansion_ram").text("RAM expansion = none");
        }
        
    });
    //--
    const speed_percentage_text =`Execute the number of frames per host refresh needed to match <span>{0}</span> of the original C64's speed.

The PAL C64 refreshes at 50.125 Hz, which doesn't match the refresh rates of most modern monitors. Similarly, the NTSC C64 runs at 59.826 Hz, which is also slightly off from today's standard.
<br>
This discrepancy can lead to stuttering or jumpy movement, depending on the content being displayed. <br><br> For a smoother video output, consider enabling the <span>vsync</span> option. Vsync synchronizes the emulation with your display's refresh rate, resulting in smoother visuals by adjusting the C64's emulation speed to match the monitor's refresh rate.
    `;
    const vsync_text=" Video output is smoother when using <span>vsync</span>. However, depending on your monitor's refresh rate, the resulting speed may not be exactly 100% of the original C64's speed.";
    speed_text={
        "every 2nd vsync": "Render one C64 frame every second vsync."+vsync_text,
        "vsync":"Render exactly one C64 frame on vsync."+vsync_text,
        "2 frames on vsync":"Render two C64 frames on vsync."+vsync_text,
        "50%":`<span>slow motion</span> ${speed_percentage_text.replace("{0}","50%")}`,
        "75%":`<span>slow motion</span> ${speed_percentage_text.replace("{0}","75%")}`,
        "100%":`<span>original speed</span> ${speed_percentage_text.replace("{0}","100%")}`,
        "120%":`<span>fast</span> ${speed_percentage_text.replace("{0}","120%")}`,
        "160%":`<span>fast</span> ${speed_percentage_text.replace("{0}","160%")}`,
        "200%":`<span>very fast</span> ${speed_percentage_text.replace("{0}","200%")}`
    }

    current_speed=100;
    set_speed = function (new_speed) {
        $("#button_speed").text("speed & frame sync = "+new_speed);
        $('#speed_text').html(speed_text[new_speed]);

        selected_speed = new_speed.replaceAll("%","").replaceAll(" ","");
        if(selected_speed.includes("vsync"))
        {
            let map = {"every2ndvsync":-2,"vsync":1,"2framesonvsync":2};
            selected_speed=map[selected_speed];
        }

        if(selected_speed == 100)
            $('#button_speed_toggle').hide();
        else
            $('#button_speed_toggle').show();
 
        current_speed=100;
        app.button_speed_toggle_click();

        save_setting('frame_sync', new_speed);
    }
    $('#choose_speed a').click(function () 
    {
        selected_speed=$(this).text();
        set_speed(selected_speed);
        $("#modal_settings").focus();
    });
    
    add_click('button_speed_toggle', function () 
    {
        hide_all_tooltips();
        if(current_speed==100)
            current_speed=selected_speed;    
        else
            current_speed=100;
     
        $('#button_speed_toggle').html(
            `
        <div>
            <svg xmlns="http://www.w3.org/2000/svg" style="margin-top:-5px" width="1.6em" height="1.6em" fill="currentColor" class="bi bi-speedometer" viewBox="0 0 16 16">
                <path style='opacity:${current_speed == 100 ? 1:1}'  d="M8 2a.5.5 0 0 1 .5.5V4a.5.5 0 0 1-1 0V2.5A.5.5 0 0 1 8 2M3.732 3.732a.5.5 0 0 1 .707 0l.915.914a.5.5 0 1 1-.708.708l-.914-.915a.5.5 0 0 1 0-.707M2 8a.5.5 0 0 1 .5-.5h1.586a.5.5 0 0 1 0 1H2.5A.5.5 0 0 1 2 8m9.5 0a.5.5 0 0 1 .5-.5h1.5a.5.5 0 0 1 0 1H12a.5.5 0 0 1-.5-.5m.754-4.246a.39.39 0 0 0-.527-.02L7.547 7.31A.91.91 0 1 0 8.85 8.569l3.434-4.297a.39.39 0 0 0-.029-.518z"/>
                <path style='opacity:${current_speed == 100 ? 1:1}' fill-rule="evenodd" d="M6.664 15.889A8 8 0 1 1 9.336.11a8 8 0 0 1-2.672 15.78zm-4.665-4.283A11.95 11.95 0 0 1 8 10c2.186 0 4.236.585 6.001 1.606a7 7 0 1 0-12.002 0"/>
            </svg>
            <div style="font-size: x-small;position: absolute;top: -4px;width:44px;text-align:center;margin-left: -11px;">
            ${current_speed>4?'&nbsp;'+current_speed+'%': current_speed<0?'&frac12;vsync':current_speed==1?'vsync':current_speed+'vsync' }
            </div>
            <div id="host_fps" style="font-size: xx-small;position: absolute;top: 32px;width:44px;text-align:center;margin-left: -11px;">
            </div>
        </div>
          `
        );

        wasm_configure("OPT_C64_SPEED_BOOST", 
            current_speed);

        $("#modal_settings").focus();
    });
    set_speed(load_setting("frame_sync","100%"));
    app.button_speed_toggle_click();
//--
set_run_ahead = function (run_ahead) {
    $("#button_run_ahead").text("run ahead = "+run_ahead);
    wasm_configure("OPT_EMU_RUN_AHEAD", 
        run_ahead.toString().replace("frames","").replace("frame",""));
}
set_run_ahead("0 frame");
$('#choose_run_ahead a').click(function () 
{
    var run_ahead=$(this).text();
    set_run_ahead(run_ahead);
    $("#modal_settings").focus();
});
//--- REU
set_expansion_ram = function (expansion) {
    $("#button_expansion_ram").text("RAM expansion = "+expansion);
    let isREU = expansion.includes("REU");

    let value = expansion.replace("REU","").replace("GeoRAM","").replace("KB","").trim();
    if(value.includes("MB"))
    {
        value = value.replace("MB","").trim();
        value = value*1024;
    }
    wasm_configure(isREU ? "REU": "GeoRAM",value);
    
}
set_expansion_ram(load_setting('expansion_ram', 'none'));

$('#choose_expansion_ram a').click(function () 
{
    var expansion_ram=$(this).text();
    set_expansion_ram(expansion_ram);
    save_setting('expansion_ram',expansion_ram)
    $("#modal_settings").focus();
});

//---
set_vic_rev = function (vic_rev) {
    $("#button_vic_rev").text("vicII rev "+vic_rev);
    wasm_configure(vic_rev);
    PAL_VIC=vic_rev.includes("PAL");;
    scaleVMCanvas();
}
set_vic_rev(load_setting('vic_rev', 'PAL 50Hz 6569 R3'));

$('#choose_vic_rev a').click(function () 
{
    var vic_rev=$(this).text();
    set_vic_rev(vic_rev);
    save_setting('vic_rev',vic_rev)
    $("#modal_settings").focus();
});

    set_sid_model = function (sid_model) {
        $("#button_sid_model").text("sid model "+sid_model);
        wasm_set_sid_model(parseInt(sid_model));
    }
    set_sid_model(load_setting('sid_model', '8580'));

    $('#choose_sid_model a').click(function () 
    {
        var sid_model=$(this).text();
        set_sid_model(sid_model);
        save_setting('sid_model',sid_model)
        $("#modal_settings").focus();
    });

    set_2nd_sid = function (sid_addr) {
        $("#button_2nd_sid").text("2nd sid "+sid_addr);
        if(sid_addr == "disabled")
        {
            wasm_set_2nd_sid(0);
        }
        else
        {
            wasm_set_2nd_sid(parseInt(sid_addr.replace("enabled at $",""),16));
        }
    }
    $('#choose_2nd_sid_addr a').click(function () 
    {
        var sid_addr=$(this).text();
        set_2nd_sid(sid_addr);
        $("#modal_settings").focus();
    });


    set_sid_engine(load_setting('sid_engine', 'ReSID - Fast'));
    function set_sid_engine(sid_engine) {
        $("#button_sid_engine").text(sid_engine);
        wasm_set_sid_engine(sid_engine);
    }
    $('#choose_sid_engine a').click(function () 
    {
        var sid_engine=$(this).text();
        set_sid_engine(sid_engine);
        save_setting('sid_engine',sid_engine);
        $("#modal_settings").focus();
    });



    set_color_palette(load_setting('color_palette', 'color'));
    function set_color_palette(color_palette) {
        $("#button_color_palette").text(color_palette.replace("_", " "));
        wasm_set_color_palette(color_palette);
    }
    $('#choose_color_palette a').click(function () 
    {
        var color_palette=$(this).text();
        set_color_palette(color_palette);
        save_setting('color_palette',color_palette);
        $("#modal_settings").focus();
    });

    setup_browser_interface();

    add_click('port1', function() {
     document.getElementById('port1').focus();
    });
    add_click('port2', function() {
     document.getElementById('port2').focus();
    });

    document.getElementById('port1').onchange = function() {
        port1 = document.getElementById('port1').value; 
        if(port1 == port2)
        {
            port2 = 'none';
            document.getElementById('port2').value = 'none';
        }
        //document.getElementById('canvas').focus();

        if(v_joystick == null && port1 == 'touch')
        {
            register_v_joystick();
            install_custom_keys();
        }
        if(port1 != 'touch' && port2 != 'touch')
        {
            unregister_v_joystick();
        }
        if(port1 == 'mouse')
        {                
            mouse_port=1;    
            canvas.addEventListener('click', request_pointerlock);
            request_pointerlock();
        }
        else if(port2 != 'mouse')
        {
            canvas.removeEventListener('click', request_pointerlock);
            remove_pointer_lock_fallback();
        }
        if(port1.startsWith('mouse touch'))
        {
            mouse_touchpad_pattern=port1;
            mouse_touchpad_port=1;
            document.addEventListener('touchstart',emulate_mouse_touchpad_start, false);
            document.addEventListener('touchmove',emulate_mouse_touchpad_move, false);
            document.addEventListener('touchend',emulate_mouse_touchpad_end, false);
        }
        else if(!port2.startsWith('mouse touch'))
        {
            document.removeEventListener('touchstart',emulate_mouse_touchpad_start, false);
            document.removeEventListener('touchmove',emulate_mouse_touchpad_move, false);
            document.removeEventListener('touchend',emulate_mouse_touchpad_end, false);
        }
        this.blur();
    }
    document.getElementById('port2').onchange = function() {
        port2 = document.getElementById('port2').value;
        if(port1 == port2 || 
           port1.indexOf("touch")>=0 && port2.indexOf("touch")>=0)
        {
            port1 = 'none';
            document.getElementById('port1').value = 'none';
        }
        //document.getElementById('canvas').focus();

        if(v_joystick == null && port2 == 'touch')
        {
            register_v_joystick();
            install_custom_keys();
        }
        if(port1 != 'touch' && port2 != 'touch')
        {
            unregister_v_joystick();
        }
        if(port2 == 'mouse')
        {                
            mouse_port=2;
            canvas.addEventListener('click', request_pointerlock);
            request_pointerlock();
        }
        else if(port1 != 'mouse')
        {
            canvas.removeEventListener('click', request_pointerlock);
            remove_pointer_lock_fallback();
        }
        if(port2.startsWith('mouse touch'))
        {
            mouse_touchpad_pattern=port2;
            mouse_touchpad_port=2;
            document.addEventListener('touchstart',emulate_mouse_touchpad_start, false);
            document.addEventListener('touchmove',emulate_mouse_touchpad_move, false);
            document.addEventListener('touchend',emulate_mouse_touchpad_end, false);
        }
        else if(!port1.startsWith('mouse touch'))
        {
            document.removeEventListener('touchstart',emulate_mouse_touchpad_start, false);
            document.removeEventListener('touchmove',emulate_mouse_touchpad_move, false);
            document.removeEventListener('touchend',emulate_mouse_touchpad_end, false);
        }
        this.blur();
    }

    // Handle touch_swap_move_button switch to update touch joystick option texts
    touch_swap_move_button_switch = document.getElementById('touch_swap_move_button');
    if(touch_swap_move_button_switch) {
        const updateTouchLayoutOptions = () => {
            const j_option1 = document.getElementById('touch_joystick1');
            const j_option2 = document.getElementById('touch_joystick2');
            const m_option1 = document.getElementById('touch_mouse1');
            const m_option2 = document.getElementById('touch_mouse2');
            
            left_handed = touch_swap_move_button_switch.checked;

            if(left_handed) {
                j_option1.textContent = j_option2.textContent = 'touch joystick (fire|move)';
                m_option1.textContent = m_option2.textContent = 'touch mouse (btn/btn|move)';

            } else {
                j_option2.textContent = j_option1.textContent = 'touch joystick (move|fire)';
                m_option1.textContent = m_option2.textContent = 'touch mouse (move|btn/btn)';
            }
            save_setting('touch_swap_move_button', touch_swap_move_button_switch.checked);


            document.getElementById('touch_swap_move_button_false').style.display=left_handed?"none":"inherit";
            document.getElementById('touch_swap_move_button_true').style.display=left_handed?"inherit":"none";

            if(v_joystick != null)
            {
                unregister_v_joystick()
                register_v_joystick();
            }
        };
        
        left_handed = load_setting('touch_swap_move_button', false);
        touch_swap_move_button_switch.checked = left_handed;
        updateTouchLayoutOptions();
        
        touch_swap_move_button_switch.addEventListener('change', updateTouchLayoutOptions);
    }

    document.getElementById('theFileInput').addEventListener("submit", function(e) {
        e.preventDefault();
        handleFileInput();
    }, false);

    add_click('drop_zone', function(e) {
        if(last_zip_archive_name != null)
        {
            file_slot_file_name = last_zip_archive_name;
            file_slot_file = last_zip_archive;
            configure_file_dialog();
        }
        else
        {
            document.getElementById('filedialog').click();
        }
    });

    document.getElementById('drop_zone').addEventListener("dragover", function(e) {
        dragover_handler(e);
    }, false);

    document.getElementById('drop_zone').addEventListener("drop", function(e) {
        drop_handler(e);
    }, false);
    document.getElementById('filedialog').addEventListener("change", function(e) {
          handleFileInput();
          this.value=null; //to be able to load the same file again on change
    }, false);

    $("html").on('dragover', function(e) {dragover_handler(e.originalEvent); return false;}) 
    .on('drop', function (e) {
        drop_handler( e.originalEvent );
        return false;
    });



//---- rom dialog start
   document.getElementById('button_rom_dialog').addEventListener("click", function(e) {
     $('#modal_settings').modal('hide');
     load_roms(false); //update to current roms
     setTimeout(function() { $('#modal_roms').modal('show');}, 500);
   }, false);

   let settings_rom_entry_label = function(rom, traits){
        let esc = v => $('<div>').text(v ?? '').html();
        let known = traits.title && traits.title.toLowerCase().indexOf("unknown")<0;
        let details = (known ? [traits.version, display_rom_id(rom.id)] : ['unknown rom'])
            .filter(d => d && d.length > 0).map(esc).join(' · ');
        return `<span style="display:flex;flex-direction:column;flex:1;min-width:0;overflow:hidden;text-align:left"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(known ? traits.title : display_rom_id(rom.id))}</span><span style="font-size:x-small;line-height:1.2;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0">${details}</span></span>`;
   }
   fill_settings_rom_choice=async function(rom_type){
        let stored_roms=await list_rom_type_entries(rom_type);
        let selected_rom=local_storage_get(rom_type);
        let found=stored_roms.some(r=>r.id==selected_rom);
        let menu=$(`#choose_settings_${rom_type}`).empty();
        menu.append($('<a class="dropdown-item d-flex align-items-center" href="#"></a>').attr('data-choice','empty')
            .append($('<span></span>').text('empty'))
            .toggleClass('active', !found));
        let label = null;
        for(let rom of stored_roms)
        {
            let traits = {};
            try { traits = wasm_rom_classify(rom.data); } catch(e) { console.error(e); }
            let item_label = settings_rom_entry_label(rom, traits);
            menu.append($('<a class="dropdown-item d-flex align-items-center" href="#"></a>').attr('data-choice',rom.id)
                .html(item_label)
                .toggleClass('active', found && rom.id==selected_rom));
            if(found && rom.id==selected_rom)
            {
                label = item_label;
            }
        }
        let button = $(`#button_settings_${rom_type}`);
        if(label == null)
        {
            button.text({basic_rom:'no basic rom',kernal_rom:'no kernal rom',char_rom:'no charset rom',vc1541_rom:'no drive rom'}[rom_type]);
        }
        else
        {
            button.html(label);
        }
   }

   for(let rom_type of ['basic_rom','kernal_rom','char_rom','vc1541_rom'])
   {
        $(`#choose_settings_${rom_type}`).on('click', 'a', async function (e) {
            e.preventDefault();
            let choice = $(this).attr('data-choice');
            save_setting(rom_type, choice=='empty' ? null : choice);
            await load_roms(true);
            if(required_roms_loaded)
            {
                Module._wasm_hard_reset();
            }
            for(let type of ['basic_rom','kernal_rom','char_rom','vc1541_rom'])
            {
                await fill_settings_rom_choice(type);
            }
            $("#modal_settings").focus();
        });
   }

   $('#modal_settings').on('show.bs.modal', function () {
     for(let rom_type of ['basic_rom','kernal_rom','char_rom','vc1541_rom'])
     {
        fill_settings_rom_choice(rom_type);
     }
   });


   $(`#button_fetch_open_roms > div`).click(function (event) 
   {
       fetchOpenROMS($(this).data('roms'));
   });

   
   var bindROMUI = function (id_dropzone, id_delete, rom_type) 
   {
        document.getElementById(id_dropzone).addEventListener("click", function(e) {
            document.getElementById('theFileInput').elements['theFileDialog'].click();
        }, false);

        document.getElementById(id_dropzone).addEventListener("dragover", function(e) {
            dragover_handler(e);
        }, false);

        document.getElementById(id_dropzone).addEventListener("drop", function(e) {
            drop_handler(e);
        }, false);

        document.getElementById(id_delete).addEventListener("click", async function(e) {
            let selected_rom=local_storage_get(rom_type);
            save_setting(rom_type, null);
            if(selected_rom)
            {
                await delete_rom(selected_rom);
            }
            await load_roms(true);
        }, false);
    }
    bindROMUI('rom_basic', 'button_delete_basic', "basic_rom");
   
    bindROMUI('rom_kernal', 'button_delete_kernal', "kernal_rom");
   
    bindROMUI('rom_charset', 'button_delete_char_rom', "char_rom");
   
    bindROMUI('rom_disk_drive', 'button_delete_disk_drive_rom', "vc1541_rom");
   
    const rom_zip_input = document.getElementById('rom_zip_file');
    rom_zip_input.addEventListener('change', async function() {
        const file = this.files[0];
        this.value = '';
        if(file == null)
        {
            return;
        }
        try{
            await install_roms_from_zip(file.name, new Uint8Array(await file.arrayBuffer()));
            for(const type of ['basic_rom','kernal_rom','char_rom','vc1541_rom'])
            {
                await fill_settings_rom_choice(type);
            }
        } catch(error) {
            console.error('Could not read system ROM ZIP archive', error);
            alert(`Could not read the ZIP file: ${error.message || error}`);
        }
    });
    for(const button_id of ['button_load_rom_zip', 'button_settings_load_rom_zip'])
    {
        document.getElementById(button_id).addEventListener('click', function() {
            rom_zip_input.click();
        });
    }


//---- rom dialog end

    document.addEventListener('keyup', keyup, false);
    document.addEventListener('keydown', keydown, false);

    window.addEventListener("gamepadconnected", function(e) {
        var gp = navigator.getGamepads()[e.gamepad.index];
        console.log("Gamepad connected at index %d: %s. %d buttons, %d axes.",
            gp.index, gp.id,
            gp.buttons.length, gp.axes.length);

        var sel1 = document.getElementById('port1');
        var opt1 = document.createElement('option');
        opt1.appendChild( document.createTextNode(gp.id) );
        opt1.value = e.gamepad.index; 
        sel1.appendChild(opt1); 

        var sel2 = document.getElementById('port2');
        var opt2 = document.createElement('option');
        opt2.appendChild( document.createTextNode(gp.id) );
        opt2.value = e.gamepad.index; 
        sel2.appendChild(opt2); 
    });
    window.addEventListener("gamepaddisconnected", (event) => {
        console.log("A gamepad disconnected:");
        console.log(event.gamepad);
        var sel1 = document.getElementById('port1');       
        for(var i=0; i<sel1.length; i++)
        {
            if(sel1.options[i].value == event.gamepad.index)
            {
                sel1.removeChild( sel1.options[i] ); 
                break;
            }
        }
        var sel2 = document.getElementById('port2');       
        for(var i=0; i<sel2.length; i++)
        {
            if(sel2.options[i].value == event.gamepad.index)
            {
                sel2.removeChild( sel2.options[i] ); 
                break;
            }
        }
    });

    scaleVMCanvas();


    var bEnableCustomKeys = true;
    if(!bEnableCustomKeys)
    {
        $("#button_custom_key").remove();
    }
    if(bEnableCustomKeys)
    {
        create_new_custom_key = false;
        add_click("button_custom_key",
            function(e) 
            {  
                create_new_custom_key = true;
                $('#input_button_text').val('');
                $('#input_action_script').val('');
 
                $('#modal_custom_key').modal('show');
            }
        );

        _cm6_current_lang = 'action_sequence';
        reconfig_editor = function(new_lang){
            if(typeof editor !== 'undefined' )
            {
                const isJs = new_lang === 'javascript';
                editor.dispatch({
                    effects: [
                        _cm6_c_lineNumbers.reconfigure(isJs ? CM6.lineNumbers() : []),
                        _cm6_c_lint.reconfigure(isJs ? [_cm6_jshintLinter, CM6.lintGutter()] : []),
                        _cm6_c_placeholder.reconfigure(isJs
                            ? CM6.placeholder("add example code with the menu button 'add'->'javascript'")
                            : CM6.placeholder("type a single key like 'B' for bomb ... or compose a sequence of actions separated by '=>'")),
                        _cm6_c_autocomplete.reconfigure(
                            isJs
                                ? CM6.autocompletion({ activateOnTyping: false })
                                : CM6.autocompletion({ override: [_cm6_actionSeqSepCompletion, _cm6_actionSeqCompletion], activateOnTyping: false })
                        )
                    ]
                });
                _cm6_current_lang = new_lang;
                $('#check_autocomplete').show();
                $('#check_livecomplete').prop('checked', true);
            }
        }
        set_complete_label = function(){
          $('#check_livecomplete_label').text(  
              $('#check_livecomplete').prop('checked') ?
              "live complete":"autocomplete on ctrl+space");
        }
        $('#check_livecomplete').change( function(){ 
            set_complete_label();
            editor.focus();
        });

        short_cut_input = document.getElementById('input_button_shortcut');
        button_delete_shortcut=$("#button_delete_shortcut");
        short_cut_input.addEventListener(
            'keydown',
            (e)=>{
                e.preventDefault();
                e.stopPropagation();
                short_cut_input.value=serialize_key_code(e);
                button_delete_shortcut.prop('disabled', false);
                validate_custom_key();
            }
        );
        short_cut_input.addEventListener(
            'keyup',
            (e)=>{
                e.preventDefault();
                e.stopPropagation();
            }
        );
        short_cut_input.addEventListener(
            'blur',
            (e)=>{
                e.preventDefault();
                e.stopPropagation();
                short_cut_input.value=short_cut_input.value.replace('^','').replace('^','');
            }
        );
        button_delete_shortcut.click(()=>{
            
            short_cut_input.value='';
            button_delete_shortcut.prop('disabled', true);
            validate_custom_key();
        });

        $('#modal_custom_key').on('show.bs.modal', function () {
          bind_custom_key();
        });
        // Prevent modal from closing when Escape is pressed while the CM6 editor has focus.
        // hide.bs.modal is cancelable via preventDefault() and fires before the modal actually hides.
        $('#modal_custom_key').on('hide.bs.modal', function(e) {
            if (typeof editor !== 'undefined' && editor.hasFocus) {
                e.preventDefault();
            }
        });

        bind_custom_key = async function () {
            $('#choose_padding a').click(function () 
            {
                 $('#button_padding').text('btn size = '+ $(this).text() ); 
            });
            $('#choose_opacity a').click(function () 
            {
                 $('#button_opacity').text('btn opacity = '+ $(this).text() ); 
            });

            function set_script_language(script_language) {
                $("#button_script_language").text(script_language);;
            }
            $('#choose_script_language a').click(function () 
            {
                let new_lang = $(this).text();
                set_script_language(new_lang);
                validate_action_script();

                reconfig_editor(new_lang);
                editor.focus();
            });

            let otherButtons=`<a class="dropdown-item ${create_new_custom_key?"active":""}" href="#" id="choose_new">&lt;new&gt;</a>`;
            for(let otherBtn of custom_keys)
            {
                let keys = otherBtn.key.split('+');
                let key_display="";
                for(key of keys)
                {
                    key_display+=`<div class="px-1" style="border-radius: 0.25em;margin-left:0.3em;background-color: var(--gray);color: white">
                    ${html_encode(key)}
                    </div>`;
                }
                otherButtons+=`<a class="dropdown-item ${!create_new_custom_key &&haptic_touch_selected.id == 'ck'+otherBtn.id ? 'active':''}" href="#" id="choose_${otherBtn.id}">
                <div style="display:flex;justify-content:space-between">
                    <div>${html_encode(otherBtn.title)}</div>
                    <div style="display:flex;margin-left:0.3em;" 
                        ${otherBtn.key==''?'hidden':''}>
                        ${key_display}
                    </div>
                </div></a>`;
            }
            
            group_list = await stored_groups();
            group_list = group_list.filter((g)=> g !== '__global_scope__');
            if(!group_list.includes(global_apptitle))
            {
                group_list.push(global_apptitle);
            }
            other_groups=``;
            for(group_name of group_list)
            {   
                other_groups+=`
            <option ${group_name === global_apptitle?"selected":""} value="${group_name}">${group_name}</option>
            `;
            }

            $('#select_other_group').tooltip('hide');

            if($("#other_buttons").html().length==0)
            {
                $("#other_buttons").html(`
                <div class="dropdown">
                    <button id="button_other_action" class="ml-4 py-0 btn btn-primary dropdown-toggle text-right" type="button" data-toggle="dropdown" aria-haspopup="true" aria-expanded="false">
                    list (${custom_keys.length})
                    </button>
                    <div id="choose_action" style="min-width:250px" class="dropdown-menu dropdown-menu-right" aria-labelledby="dropdownMenuButton">
                    
                    <div style="width:100%;display:flex;justify-content:center">
                        <select onclick="event.stopPropagation();" id="select_other_group" 
                            style="width:95%"
                            class="custom-select" data-placement="left" data-toggle="tooltip" title="action button group">
                        ${other_groups}
                        </select>
                    </div>
                    <div id="other_buttons_content">
                    ${otherButtons}
                    </div>
                    <div class="mt-3 px-2" style="width:100%;display: grid;grid-template-columns: 1.5fr 1fr;">
                    <button type="button" id="button_delete_group" class="btn btn-danger justify-start">delete group</button>
                    <button type="button" id="button_new_group" class="btn btn-primary justify-end" style="grid-column:2/2">+ group</button>
                    </div>

                    </div>
                </div>`
                );

                document.getElementById("button_delete_group").addEventListener("click",
                    (e)=>{
                        e.stopPropagation();
                        if(confirm(`delete all actions specific to group ${global_apptitle}?`))
                        {
                            delete_button_group(global_apptitle);
                            switch_to_other_group(default_app_title);                       
                        }    
                    }, false
                );
                document.getElementById("button_new_group").addEventListener("click",
                    (e)=>{
                        e.stopPropagation();    
                        let new_group_name = prompt(`group name`);
                        if(new_group_name!==null)
                        {
                            save_new_empty_group(new_group_name);
                            switch_to_other_group(new_group_name);
                        }
                    }, false
                );
                document.getElementById('select_other_group').onchange = function() {
                    let title=document.getElementById('select_other_group').value; 
                    switch_to_other_group(title)
                }
            }
            else
            {
                $("#button_other_action").html(`list (${custom_keys.length})`);
                $("#other_buttons_content").html(otherButtons);
                $("#select_other_group").html(other_groups);
            }

            //dont show delete group when on default group and no actions in it
            if(otherButtons.length===0 && global_apptitle === default_app_title)
                $("#button_delete_group").hide();
            else
                $("#button_delete_group").show();


            $('#choose_action a').click(function () 
            {
                let btn_id = this.id.replace("choose_","");
                if(btn_id == "new"){
                    if(create_new_custom_key)
                        return;
                    create_new_custom_key=true;
                }
                else
                {
                    create_new_custom_key=false;
                    var btn_def = custom_keys.find(el=>el.id == btn_id);
                   
                    haptic_touch_selected= {id: 'ck'+btn_def.id};
                }
                bind_custom_key();
                reset_validate();
            });


            switch_to_other_group=(title)=>
            {
                global_apptitle = title; 
             
                get_custom_buttons(global_apptitle, 
                    function(the_buttons) {
                        custom_keys = the_buttons;
                        for(let param_button of call_param_buttons)
                        {
                            custom_keys.push(param_button);
                        }

                        create_new_custom_key=true;
                        
                        install_custom_keys();
                        bind_custom_key();
                    }
                );
            }

            reset_validate();
            if(create_new_custom_key)
            {
                $('#button_delete_custom_button').hide();
                $('#check_app_scope').prop('checked',true);
                $('#input_button_text').val('');
                $('#input_button_shortcut').val('');

                $('#input_action_script').val('');
                if(typeof(editor) !== 'undefined') editor.getDoc().setValue("");
                $('#button_reset_position').prop('disabled', true);
                button_delete_shortcut.prop('disabled', true);
                $('#button_padding').prop('disabled', true);
                $('#button_opacity').prop('disabled', true);
     
            }
            else
            {
                var btn_def = custom_keys.find(el=> ('ck'+el.id) == haptic_touch_selected.id);

                $('#button_reset_position').prop('disabled', btn_def.currentX !== undefined &&
                    btn_def.currentX==0 && btn_def.currentY==0);
     
                set_script_language(btn_def.lang);
                $('#input_button_text').val(btn_def.title);
                $('#input_button_shortcut').val(btn_def.key);
                
                let padding = btn_def.padding == undefined ? 'default':btn_def.padding ;
                $('#button_padding').text('btn size = '+ padding );
                let opacity = btn_def.opacity == undefined ? 'default':btn_def.opacity ;
                $('#button_opacity').text('btn opacity = '+ opacity);
                
                $('#check_app_scope').prop('checked',btn_def.app_scope);
                $('#input_action_script').val(btn_def.script);
                if(typeof(editor) !== 'undefined') editor.getDoc().setValue(btn_def.script);

                $('#button_delete_custom_button').show();
                
                button_delete_shortcut.prop('disabled',btn_def.key == "");
                $('#button_padding').prop('disabled', btn_def.title=='');
                $('#button_opacity').prop('disabled', btn_def.title=='');
     
                //show errors
                validate_action_script();
            }

            if(btn_def !== undefined && btn_def.transient !== undefined && btn_def.transient)
            {
                $('#check_app_scope_label').html(
                    '[ transient button from preconfig, globally visible ]'
                );
                $('#check_app_scope').prop("disabled",true);
            }
            else
            {
                $('#check_app_scope').prop("disabled",false);
                set_scope_label = function (){
                    $('#check_app_scope_label').html(
                        $('#check_app_scope').prop('checked') ? 
                        '[ currently visible only for '+global_apptitle+' ]' :
                        '[ currently globally visible ]'
                    );
                }
                set_scope_label();
                $('#check_app_scope').change( set_scope_label ); 
            }

            
            if(is_running())
            {
                wasm_halt();
            }

            //click function
            var on_add_action = function() {
                var txt= $(this).text();

                let doc = editor.getDoc();
                let cursor = doc.getCursor();
                doc.replaceRange(txt, cursor);
                editor.focus();
                validate_action_script();
            };

            $('#predefined_actions').collapse('hide');

            //Special Keys action
            var list_actions=['Space','Comma','F1','F3','F5','F8','runStop','restore','commodore', 'Delete','Enter','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','ShiftLeft','rightShift','ControlLeft'];
            var html_action_list='';
            list_actions.forEach(element => {
                html_action_list +='<a class="dropdown-item" href="#">'+element+'</a>';
            });
            $('#add_special_key').html(html_action_list);
            $('#add_special_key a').click(on_add_action);

            //joystick1 action
            var list_actions=['j1fire1','j1fire0','j1down1','j1down0','j1up1','j1up0','j1right1','j1right0','j1left1','j1left0'];
            var html_action_list='';
            list_actions.forEach(element => {
                html_action_list +='<a class="dropdown-item" href="#">'+element+'</a>';
            });
            $('#add_joystick1_action').html(html_action_list);
            $('#add_joystick1_action a').click(on_add_action);


            //joystick2 action
            var list_actions=['j2fire1','j2fire0','j2down1','j2down0','j2up1','j2up0','j2right1','j2right0','j2left1','j2left0'];
            var html_action_list='';
            list_actions.forEach(element => {
                html_action_list +='<a class="dropdown-item" href="#">'+element+'</a>';
            });
            $('#add_joystick2_action').html(html_action_list);
            $('#add_joystick2_action a').click(on_add_action);

            //timer action
            var list_actions=['100ms','300ms','1000ms', 'loop2{','loop3{','loop6{', '}','await_action_button_released'];
            html_action_list='';
            list_actions.forEach(element => {
                html_action_list +='<a class="dropdown-item" href="#">'+element+'</a>';
            });
            $('#add_timer_action').html(html_action_list);
            $('#add_timer_action a').click(on_add_action);
            
            //system action
            var list_actions=['toggle_run','take_snapshot', 'restore_last_snapshot', 'swap_joystick', 'keyboard', 'fullscreen','menubar', 'pause', 'run', 'clipboard_paste', 'datasette_play','datasette_stop','datasette_rewind','toggle_action_buttons','toggle_speed'];
            html_action_list='';
            list_actions.forEach(element => {
                html_action_list +='<a class="dropdown-item" href="#">'+element+'</a>';
            });
            $('#add_system_action').html(html_action_list);
            $('#add_system_action a').click(on_add_action);

            //script action
            var list_actions=['simple while', 'peek & poke', 'API example', 'aimbot', 'keyboard combos'];
            html_action_list='';
            list_actions.forEach(element => {
                html_action_list +='<a class="dropdown-item" href="#">'+element+'</a>';
            });
            $('#add_javascript').html(html_action_list);
            $('#add_javascript a').click(
                function() {
                    var txt= $(this).text();

                    var action_script_val = $('#input_action_script').val();
                    if(action_script_val.trim().length==0)
                    {
                        if(txt=='simple while')                
                            action_script_val = 'while(not_stopped(this_id))\n{\n  await action("A=>200ms");\n}';
                        else if(txt=='peek & poke')
                        {
                            action_script_val = 
`let orig_color = wasm_peek(0xD020);
for(let i=0;not_stopped(this_id);i++)
{
	wasm_poke( 0xD020, i%15);
	await action("200ms");
}
wasm_poke(0xD020, orig_color);`;
                        }
                        else if(txt=='API example')
                            action_script_val = '//example of the API\nwhile(not_stopped(this_id))\n{\n  //wait some time\n  await action("100ms");\n\n  //get information about the sprites 0..7\n  var y_light=sprite_ypos(0);\n  var y_dark=sprite_ypos(0);\n\n  //reserve exclusive port 1..2 access (manual joystick control is blocked)\n  set_port_owner(1,PORT_ACCESSOR.BOT);\n  await action(`j1left1=>j1up1=>400ms=>j1left0=>j1up0`);\n  //give control back to the user\n  set_port_owner(1,PORT_ACCESSOR.MANUAL);\n}';
                        else if(txt=='aimbot')
                            action_script_val = '//archon aimbot\nconst port_light=1, port_dark=2, sprite_light=0, sprite_dark=1;\n\nwhile(not_stopped(this_id))\n{\n  await aim_and_shoot( port_light /* change bot side here ;-) */ );\n  await action("100ms");\n}\n\nasync function aim_and_shoot(port)\n{ \n  var y_light=sprite_ypos(sprite_light);\n  var y_dark=sprite_ypos(sprite_dark);\n  var x_light=sprite_xpos(sprite_light);\n  var x_dark=sprite_xpos(sprite_dark);\n\n  var y_diff=Math.abs(y_light - y_dark);\n  var x_diff=Math.abs(x_light - x_dark);\n  var angle = shoot_angle(x_diff,y_diff);\n\n  var x_aim=null;\n  var y_aim=null;\n  if( y_diff<10 || 26<angle && angle<28 )\n  {\n     var x_rel = (port == port_dark) ? x_dark-x_light: x_light-x_dark;  \n     x_aim=x_rel > 0 ?"left":"right";   \n  }\n  if( x_diff <10 || 26<angle && angle<28)\n  {\n     var y_rel = (port == port_dark) ? y_dark-y_light: y_light-y_dark;  \n     y_aim=y_rel > 0 ?"up":"down";   \n  }\n  \n  if(x_aim != null || y_aim != null)\n  {\n    set_port_owner(port, \n      PORT_ACCESSOR.BOT);\n    await action(`j${port}left0=>j${port}up0`);\n\n    await action(`j${port}fire1`);\n    if(x_aim != null)\n     await action(`j${port}${x_aim}1`);\n    if(y_aim != null)\n      await action(`j${port}${y_aim}1`);\n    await action("60ms");\n    if(x_aim != null)\n      await action(`j${port}${x_aim}0`);\n    if(y_aim != null)\n      await action(`j${port}${y_aim}0`);\n    await action(`j${port}fire0`);\n    await action("60ms");\n\n    set_port_owner(\n      port,\n      PORT_ACCESSOR.MANUAL\n    );\n    await action("500ms");\n  }\n}\n\nfunction shoot_angle(x, y) {\n  return Math.atan2(y, x) * 180 / Math.PI;\n}';
                        else if(txt=='keyboard combos')
                            action_script_val =
`//example for key combinations
//here CTRL+1 which gives a black cursor
press_key('ControlLeft');
press_key('1');
release_key('1');
release_key('ControlLeft');`;
                        set_script_language('javascript');
                        reconfig_editor('javascript');
                    }
                    else
                    {
                        alert('first empty manually the existing script code then try again to insert '+txt+' template')
                    }

                    editor.getDoc().setValue(action_script_val);
                    //$('#input_action_script').val(action_script_val);
                    editor.focus();
                    validate_action_script();
                }
            );
        };

        turn_on_full_editor = ()=>{
            const textarea = document.getElementById("input_action_script");

            // CM6 Compartments for dynamic reconfiguration
            _cm6_c_lineNumbers  = new CM6.Compartment();
            _cm6_c_lint         = new CM6.Compartment();
            _cm6_c_placeholder  = new CM6.Compartment();
            _cm6_c_theme        = new CM6.Compartment();
            _cm6_c_autocomplete = new CM6.Compartment();

            // jshint-based linter for CM6
            _cm6_jshintLinter = CM6.linter((view) => {
                const code = view.state.doc.toString();
                if (typeof JSHINT === 'undefined') return [];
                const wrapped = `(async function(){\n${code}\n})();`;
                JSHINT(wrapped, { esversion: 10, undef: false, asi: true, expr: true, strict: false });
                const errors = JSHINT.errors || [];
                const diagnostics = [];
                const docLines = view.state.doc.lines;
                for (const err of errors) {
                    if (!err) continue;
                    if (err.line <= 1 || err.line > docLines + 1) continue;
                    const lineNo = Math.min(Math.max((err.line || 1) - 1, 1), docLines);
                    const line   = view.state.doc.line(lineNo);
                    const from   = Math.min(line.from + Math.max(0, (err.character || 1) - 1), view.state.doc.length);
                    const to     = Math.min(Math.max(from + 1, line.from), line.to);
                    diagnostics.push({
                        from, to,
                        severity: (err.code && err.code[0] === 'W') ? 'warning' : 'error',
                        message:  err.reason
                    });
                }
                return diagnostics;
            });

            // Custom completion source: all window globals (wasm_* boosted) + property access
            const globalCompletionSource = (context) => {
                // Property access: console.l  /  window.document.body.s
                const dotMatch = context.matchBefore(/[\w$]+(\.[\w$]+)*\.\w*/);
                if (dotMatch) {
                    const lastDot  = dotMatch.text.lastIndexOf('.');
                    const objPath  = dotMatch.text.slice(0, lastDot);
                    try {
                        let obj = window;
                        for (const part of objPath.split('.')) {
                            obj = obj[part];
                            if (obj == null) return null;
                        }
                        const options = [];
                        const seen    = new Set();
                        let   proto   = obj;
                        while (proto !== null && proto !== Object.prototype) {
                            for (const key of Object.getOwnPropertyNames(proto)) {
                                if (seen.has(key)) continue;
                                seen.add(key);
                                const type = typeof obj[key] === 'function' ? 'function' : 'variable';
                                options.push({ label: key, type });
                            }
                            proto = Object.getPrototypeOf(proto);
                        }
                        return { from: dotMatch.from + lastDot + 1, options, validFor: /^[\w$]*$/ };
                    } catch(e) {}
                    return null;
                }
                // Top-level identifier: wasm_  /  cons  /  action
                const word = context.matchBefore(/[\w$]*/);
                if (!word || (word.from === word.to && !context.explicit)) return null;
                const options = [];
                const seen = new Set();
                for (const key of Object.getOwnPropertyNames(window)) {
                    try {
                        if (key.length < 2 || seen.has(key)) continue;
                        seen.add(key);
                        const val = window[key];
                        const type = typeof val === 'function' ? 'function' :
                                     (val && typeof val === 'object') ? 'namespace' : 'variable';
                        options.push({
                            label: key,
                            type,
                            boost: key.startsWith('wasm_') ? 5 : 0
                        });
                    } catch(e) {}
                }
                return { from: word.from, options, validFor: /^[\w$]*$/ };
            };

            // Action Sequence Script vocabulary (matches vc64_action_script.js)
            const actionSeqKeywords = [
                'pause', 'run', 'toggle_run', 'toggle_warp', 'toggle_speed',
                'take_snapshot', 'keyboard', 'menubar', 'clipboard_paste',
                'fullscreen', 'restore_last_snapshot', 'swap_joystick',
                'datasette_play', 'datasette_stop', 'datasette_rewind',
                'await_action_button_released', 'toggle_action_buttons', '}'
            ];

            // Suggests => separator right after a complete action-sequence command
            _cm6_actionSeqSepCompletion = (context) => {
                const word = context.matchBefore(/[^\s=>]+/);
                if (!word) return null;
                const w = word.text;
                const keyNames = typeof key_translation_map !== 'undefined'
                    ? Object.keys(key_translation_map) : [];
                const isComplete =
                    actionSeqKeywords.includes(w)     ||
                    /^loop\d+\{$/.test(w)             ||
                    /^\d+ms$/.test(w)                 ||
                    (w.startsWith('press')   && keyNames.includes(w.slice(5)))  ||
                    (w.startsWith('release') && keyNames.includes(w.slice(7))) ||
                    /^j[12](fire|up|down|left|right)[01]$/.test(w);
                if (!isComplete) return null;
                return {
                    from: word.to,
                    options: [{ label: '=>', type: 'keyword', detail: 'next action', apply: '=>' }],
                    validFor: /^$/
                };
            };

            // Action Sequence Script autocomplete source
            _cm6_actionSeqCompletion = (context) => {
                // Separator suggestion: triggered when user types '='
                const eqMatch = context.matchBefore(/=+/);
                if (eqMatch && eqMatch.from < eqMatch.to) {
                    return {
                        from: eqMatch.from,
                        options: [{ label: '=>', type: 'keyword', detail: 'next action', apply: '=>' }],
                        validFor: /^=+>?$/
                    };
                }

                const word = context.matchBefore(/[^\s=>]*/);
                if (!word || (word.from === word.to && !context.explicit)) return null;

                const keyNames = typeof key_translation_map !== 'undefined'
                    ? Object.keys(key_translation_map) : [];

                // Word is already a complete command → only _cm6_actionSeqSepCompletion shows =>
                const w = word.text;
                const isComplete =
                    actionSeqKeywords.includes(w) || /^loop\d+\{$/.test(w) || /^\d+ms$/.test(w) ||
                    (w.startsWith('press')   && keyNames.includes(w.slice(5)))  ||
                    (w.startsWith('release') && keyNames.includes(w.slice(7))) ||
                    /^j[12](fire|up|down|left|right)[01]$/.test(w);
                if (isComplete) return null;

                const options = [];
                for (const kw of actionSeqKeywords) options.push({ label: kw, type: 'keyword' });

                options.push({ label: 'loop5{', type: 'function', detail: 'repeat N times' });
                options.push({ label: '500ms',  type: 'variable', detail: 'wait N ms'     });
                options.push({ label: "''",     type: 'string',   detail: 'type text',
                    apply: (view, _c, from, to) => {
                        view.dispatch({
                            changes: { from, to, insert: "''" },
                            selection: { anchor: from + 1 }
                        });
                    }
                });

                for (const key of keyNames) {
                    options.push({ label: 'press'   + key, type: 'variable', detail: 'press key'   });
                    options.push({ label: 'release' + key, type: 'variable', detail: 'release key' });
                }

                for (const port of [1, 2])
                    for (const dir of ['fire', 'up', 'down', 'left', 'right'])
                        for (const state of [0, 1]) {
                            const lbl = `j${port}${dir}${state}`;
                            options.push({ label: lbl, type: 'variable',
                                           detail: `port${port} ${dir} ${state ? 'press' : 'release'}` });
                        }

                return { from: word.from, options, validFor: /^[^\s=>]*$/ };
            };

            // vc64dark syntax token highlight style
            const vc64darkHighlight = CM6.HighlightStyle.define([
                { tag: CM6.tags.keyword,                   color: "#659dd4" },
                { tag: CM6.tags.operator,                  color: "#d4d4d4" },
                { tag: [CM6.tags.variableName,
                         CM6.tags.local(CM6.tags.variableName)], color: "#72c3b0" },
                { tag: CM6.tags.definition(CM6.tags.variableName), color: "#ddd9ac" },
                { tag: CM6.tags.typeName,                  color: "#f07178" },
                { tag: CM6.tags.className,                 color: "#FFCB6B" },
                { tag: CM6.tags.atom,                      color: "#F78C6C" },
                { tag: CM6.tags.number,                    color: "#c19177" },
                { tag: CM6.tags.string,                    color: "#c5947a" },
                { tag: CM6.tags.comment,                   color: "#759458", fontStyle: "italic" },
                { tag: CM6.tags.propertyName,              color: "#a9dbfc" },
                { tag: CM6.tags.tagName,                   color: "#FF5370" },
                { tag: CM6.tags.meta,                      color: "#FFCB6B" },
                { tag: CM6.tags.attributeName,             color: "#C792EA" },
                { tag: CM6.tags.invalid,                   color: "#fff", backgroundColor: "#FF5370" }
            ]);

            // vc64dark structural theme
            const vc64darkTheme = CM6.EditorView.theme({
                "&": {
                    backgroundColor: "var(--darkbg)",
                    color:           "var(--lightgray)"
                },
                ".cm-content": { caretColor: "#FFCC00" },
                "&.cm-focused .cm-cursor": { borderLeftColor: "#FFCC00" },
                ".cm-gutters": {
                    backgroundColor: "var(--darkbg)",
                    color:           "#546E7A",
                    border:          "none"
                },
                ".cm-gutterElement": { color: "#546E7A" },
                "&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection": {
                    backgroundColor: "rgba(128, 203, 196, 0.2)"
                },
                ".cm-activeLine":       { backgroundColor: "var(--dark)" },
                ".cm-activeLineGutter": { backgroundColor: "var(--dark)" },
                ".cm-matchingBracket":  { textDecoration: "underline", color: "var(--warning) !important" }
            }, { dark: true });

            const startState = CM6.EditorState.create({
                doc: textarea.value,
                extensions: [
                    _cm6_c_lineNumbers.of(CM6.lineNumbers()),
                    CM6.highlightActiveLine(),
                    CM6.indentOnInput(),
                    CM6.syntaxHighlighting(CM6.defaultHighlightStyle, { fallback: true }),
                    CM6.bracketMatching(),
                    CM6.closeBrackets(),
                    _cm6_c_autocomplete.of(CM6.autocompletion({ activateOnTyping: false })),
                    ...(()=>{ const jsSupport = CM6.javascript(); return [jsSupport, jsSupport.language.data.of({ autocomplete: globalCompletionSource })]; })(),
                    _cm6_c_lint.of([_cm6_jshintLinter, CM6.lintGutter()]),
                    CM6.keymap.of([
                        ...CM6.closeBracketsKeymap,
                        ...CM6.defaultKeymap,
                        ...CM6.historyKeymap,
                        ...CM6.completionKeymap,
                        CM6.indentWithTab,
                        { key: "Ctrl-Space", run: CM6.startCompletion }
                    ]),
                    CM6.history(),
                    _cm6_c_placeholder.of(CM6.placeholder("add example code with the menu button 'add'->'javascript'")),
                    _cm6_c_theme.of([]),
                    CM6.EditorView.lineWrapping,
                    CM6.EditorView.updateListener.of((update) => {
                        if (update.docChanged) {
                            textarea.value = update.view.state.doc.toString();
                            if (update.transactions.some(tr => tr.isUserEvent("input.type") || (tr.isUserEvent("input.complete") && _cm6_current_lang !== 'javascript'))) {
                                const check_livecomplete = $('#check_livecomplete');
                                if (check_livecomplete.is(":visible") && check_livecomplete.prop('checked')) {
                                    const pos      = update.state.selection.main.head;
                                    const lastChar = update.state.doc.sliceString(pos - 1, pos);
                                    if (/[\w$.]/.test(lastChar)) {
                                        requestAnimationFrame(() => CM6.startCompletion(update.view));
                                    }
                                }
                            }
                            validate_action_script();
                        }
                        if (update.selectionSet && !update.docChanged
                                && _cm6_current_lang !== 'javascript') {
                            const view = update.view;
                            setTimeout(() => CM6.startCompletion(view), 10);
                        }
                    })
                ]
            });

            // Insert editor right after the textarea
            const editorWrapper = document.createElement('div');
            textarea.insertAdjacentElement('afterend', editorWrapper);

            editor = new CM6.EditorView({
                state: startState,
                parent: editorWrapper
            });
            textarea.style.display = 'none';

            // Keep focus/cursor in the editor when Escape is pressed.
            // Bubble-phase listener on editor.dom: CM6 handles Escape first (e.g. closes
            // the autocomplete popup), then we stop the event before it reaches the
            // Bootstrap modal, whose keydown handler would otherwise steal focus.
            editor.dom.addEventListener('keydown', (event) => {
                if (event.key === "Escape") {
                    event.stopPropagation();
                }
            });

            // Compatibility shims to keep existing CM5-style API calls working
            editor.save = () => { textarea.value = editor.state.doc.toString(); };
            editor.toTextArea = () => {
                editor.destroy();
                editorWrapper.remove();
                textarea.style.display = '';
                editor = undefined;
            };
            editor.getDoc = () => ({
                setValue: (val) => editor.dispatch({
                    changes: { from: 0, to: editor.state.doc.length, insert: val }
                }),
                getCursor:    () => editor.state.selection.main.head,
                replaceRange: (text, pos) => editor.dispatch({
                    changes: { from: pos, insert: text }
                })
            });

            if ((call_param_dark == null || call_param_dark) && load_setting('dark_switch', true)) {
                editor.dispatch({ effects: _cm6_c_theme.reconfigure([vc64darkTheme,
                    CM6.syntaxHighlighting(vc64darkHighlight)]) });
            }
            reconfig_editor($("#button_script_language").text());
            editor.dom.style.width    = "100%";
            editor.dom.style.minHeight = "60px";

            $("#button_script_add, #button_script_language").each(function(){
                $(this).prop('disabled', false)
                       .removeClass("btn-secondary")
                       .addClass("btn-primary");
            });
        }



        //CM6 (jshint + codemirror6 bundle) is loaded statically in shell.html header
        $('#modal_custom_key').on('shown.bs.modal', function () 
        {
            turn_on_full_editor();
        });



        $('#modal_custom_key').on('hidden.bs.modal', function () {
            if(typeof editor != 'undefined')
            {
                editor.toTextArea();
            }
            create_new_custom_key=false;
        
            if(is_running())
            {
                wasm_run();
            }

        });


        $('#input_button_text').keyup( function () {
            validate_custom_key(); 
            let empty=document.getElementById('input_button_text').value =='';
            $('#button_padding').prop('disabled', empty);
            $('#button_opacity').prop('disabled', empty);
            return true;
        } );
        $('#input_action_script').keyup( function () {validate_action_script(); return true;} );


        $('#button_reset_position').click(function(e) 
        {
            var btn_def = custom_keys.find(el=> ('ck'+el.id) == haptic_touch_selected.id);
            if(btn_def != null)
            {
                btn_def.currentX=0;
                btn_def.currentY=0;
                btn_def.position= "top:50%;left:50%";
                install_custom_keys();
                $('#button_reset_position').prop('disabled',true);
                save_custom_buttons(global_apptitle, custom_keys);
            }
        });

        $('#button_save_custom_button').click(async function(e) 
        {
            editor.save();
            if( (await validate_custom_key_form()) == false)
                return;

            let padding = $('#button_padding').text().split("=")[1].trim();
            let opacity = $('#button_opacity').text().split("=")[1].trim();
            if(create_new_custom_key)
            {
                //create a new custom key buttom  
                let new_button={  id: custom_keys.length
                      ,title: $('#input_button_text').val()
                      ,key: $('#input_button_shortcut').val()
                      ,app_scope: $('#check_app_scope').prop('checked')
                      ,script:  $('#input_action_script').val()
                      ,position: "top:50%;left:50%"
                      ,lang: $('#button_script_language').text()
                    };
                if(padding != 'default')
                {
                    new_button.padding=padding;
                }
                if(opacity != 'default')
                {
                    new_button.opacity=opacity;
                }
                custom_keys.push(new_button);

                movable_action_buttons=true;
                $('#movable_action_buttons_in_settings_switch').prop('checked', movable_action_buttons);
                $('#move_action_buttons_switch').prop('checked',movable_action_buttons);

                install_custom_keys();
                create_new_custom_key=false;
            }
            else
            {
                var btn_def = custom_keys.find(el=> ('ck'+el.id) == haptic_touch_selected.id);
                btn_def.title = $('#input_button_text').val();
                btn_def.key = $('#input_button_shortcut').val();
                btn_def.app_scope = $('#check_app_scope').prop('checked');
                btn_def.script = $('#input_action_script').val();
                btn_def.lang = $('#button_script_language').text();
                btn_def.padding=padding;
                if(padding == 'default')
                {
                    delete btn_def.padding;    
                }
                btn_def.opacity=opacity;
                if(opacity == 'default')
                {
                    delete btn_def.opacity;    
                }
                install_custom_keys();
            }
            $('#modal_custom_key').modal('hide');
            save_custom_buttons(global_apptitle, custom_keys);
        });

        $('#button_delete_custom_button').click(function(e) 
        {
            let id_to_delete =haptic_touch_selected.id.substring(2);

            get_running_script(id_to_delete).stop_request=true;

            custom_keys =custom_keys.filter(el=> +el.id != id_to_delete);            
            install_custom_keys();
            $('#modal_custom_key').modal('hide');
            save_custom_buttons(global_apptitle, custom_keys);
        });

        custom_keys = [];
        action_scripts= {};

        get_custom_buttons(global_apptitle, 
            function(the_buttons) {
                custom_keys = the_buttons;                
                for(let param_button of call_param_buttons)
                {
                    custom_keys.push(param_button);
                }
                install_custom_keys();
            }
        );
        //install_custom_keys();
    }

    app.button_show_menu_click();
    return;
}

//---- start custom keys ------
    function install_custom_keys(){
        //requesting to stop all scripts ... because the custom keys are going to be removed
        //and there is no way to stop their script by clicking the removed button again ...
        stop_all_scripts();

        //remove all existing custom key buttons
        $(".custom_key").remove();
        
        //insert the new buttons
        custom_keys.forEach(function (element, i) {
            element.id = element.transient !== undefined && element.transient ? element.id : i;

            if(element.transient && element.title == undefined ||
                element.title=="")
            {//don't render transient buttons if no title
                return;
            }

            var btn_html='<button id="ck'+element.id+'" class="btn btn-secondary btn-sm custom_key" style="position:absolute;'+element.position+';';
            if(element.transient)
            {
                btn_html += 'border-width:3px;border-color: rgb(100, 133, 188);'; //cornflowerblue=#6495ED
            }
            else if(element.app_scope==false)
            {
                btn_html += 'border-width:3px;border-color: #99999999;';
            }
            if(element.padding != undefined && element.padding != 'default')
            {
                btn_html += '--padding:'+element.padding+'em;';
            }
            if(element.opacity != undefined && element.opacity != 'default')
            {
                btn_html += 'opacity:'+element.opacity+' !important;';
            }
            if(movable_action_buttons)
            {
                btn_html += 'box-shadow: 0.12em 0.12em 0.5em rgba(0, 0, 0, 0.9);';
            }

            btn_html += 'touch-action:none">'+html_encode(element.title)+'</button>';

            $('#div_canvas').append(btn_html);
            action_scripts["ck"+element.id] = element.script;

            let custom_key_el = document.getElementById(`ck${element.id}`);
            
            // Set position via CSS custom properties
            if(element.currentX) {
                custom_key_el.style.setProperty('--tx', element.currentX + 'px');
                custom_key_el.style.setProperty('--ty', element.currentY + 'px');
            }
            if(!movable_action_buttons)
            {//when action buttons locked
             //process the mouse/touch events immediatly, there is no need to guess the gesture
                let action_function = function(e) 
                {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    var action_script = action_scripts['ck'+element.id];

                    let running_script=get_running_script(element.id);                    
                    if(running_script.running == false)
                    {
                      running_script.action_button_released = false;
                    }
                    
                    custom_key_el.setAttribute('key-state', 'pressed');
                    
                    execute_script(element.id, element.lang, action_script);

                };
                let mark_as_released = function(e) 
                {
                    e.stopImmediatePropagation();
                    e.preventDefault();
                    get_running_script(element.id).action_button_released = true;
                    custom_key_el.setAttribute('key-state', '');
                };

                custom_key_el.addEventListener("pointerdown", (e)=>{
                    custom_key_el.setPointerCapture(e.pointerId);
                    action_function(e);
                },false);
                custom_key_el.addEventListener("pointerup", mark_as_released,false);
                custom_key_el.addEventListener("lostpointercapture", mark_as_released);
                custom_key_el.addEventListener("touchstart",(e)=>e.stopImmediatePropagation());
   
            }
            else
            {
                add_pencil_support(custom_key_el);
                custom_key_el.addEventListener("click",(e)=>
                {
                    e.stopImmediatePropagation();
                    e.preventDefault();      
                    //at the end of a drag ignore the click
                    if(just_dragged)
                        return;
    
                    var action_script = action_scripts['ck'+element.id];

                    custom_key_el.setAttribute('key-state', 'pressed');
                    setTimeout(() => custom_key_el.setAttribute('key-state', ''), 200);
                    
                    get_running_script(element.id).action_button_released = true;
                    execute_script(element.id, element.lang, action_script);
                });
            }


        });

        if(movable_action_buttons)
        {
            install_drag();
        }
        for(b of call_param_buttons)
        {   //start automatic run actions built from a call param
            if(b.run)
            {
                if(b.auto_started === undefined)
                {//only start one time
                    execute_script(b.id, b.lang, b.script);
                    b.auto_started = true;
                }

                if(get_running_script(b.id).running)
                {//if it still runs  
                    $('#ck'+b.id).css("background-color", "var(--red)");
                }
            }
        }
    }


    function install_drag()
    {
        dragItems = [];
        container = document;

        active = false;
        currentX=0;
        currentY=0;
        initialX=0;
        initialY=0;
    
        xOffset = { };
        yOffset = { };

        custom_keys.forEach(function (element, i) {
            dragItems.push(document.querySelector("#ck"+element.id));
            xOffset["ck"+element.id] = element.currentX;
            yOffset["ck"+element.id] = element.currentY;
        });

        container.addEventListener("pointerdown", dragStart, false);
        container.addEventListener("pointerup", dragEnd, false);
        container.addEventListener("pointermove", drag, false);
    }


    function dragStart(e) {
      if (dragItems.includes(e.target)) {  
        //console.log('drag start:' +e.target.id);  
        dragItem = e.target;
        active = true;
        haptic_active=false;
        timeStart = Date.now(); 

        if(xOffset[e.target.id] === undefined)
        {
            xOffset[e.target.id] = 0;
            yOffset[e.target.id] = 0;
        }
        currentX = xOffset[e.target.id];
        currentY = yOffset[e.target.id];
        startX = currentX;
        startY = currentY;        

        
        setTimeout(() => {
            checkForHapticTouch(e);
        }, 600);
        

        if (e.type === "touchstart") {
            initialX = e.touches[0].clientX - xOffset[e.target.id];
            initialY = e.touches[0].clientY - yOffset[e.target.id];
        } else {
            initialX = e.clientX - xOffset[e.target.id];
            initialY = e.clientY - yOffset[e.target.id];
        }

        just_dragged=false;
      }
    }



    function checkForHapticTouch(e)
    {
        if(active)
        {
            var dragTime = Date.now()-timeStart;
            if(!just_dragged && dragTime > 300)
            {
                haptic_active=true;
                haptic_touch_selected= e.target;
                $('#modal_custom_key').modal('show');
            }
        }
    }


    function dragEnd(e) {
      if (active) {
        //console.log('drag end:' +e.target.id);  
 
        if(!haptic_active)
        {
            checkForHapticTouch(e);
        }
        initialX = currentX;
        initialY = currentY;

        var ckdef = custom_keys.find(el => ('ck'+el.id) == dragItem.id); 
        
        if(ckdef.currentX === undefined)
        {
            ckdef.currentX = 0;
            ckdef.currentY = 0;
        }

        if(just_dragged)
        {
            ckdef.currentX = currentX;
            ckdef.currentY = currentY;
         
            //save new position
            save_custom_buttons(global_apptitle, custom_keys);
        }
        
        dragItem = null;
        active = false;
      }
    }

    function drag(e) {
      if (active && !haptic_active) {
        e.preventDefault();

        if(dragItems.includes(e.target) && e.target != dragItem)
          return; // custom key is dragged onto other custom key, don't allow that
 
       // console.log('drag:' +e.target.id);  

        if (e.type === "touchmove") {
          currentX = e.touches[0].clientX - initialX;
          currentY = e.touches[0].clientY - initialY;
        } else {
          currentX = e.clientX - initialX;
          currentY = e.clientY - initialY;
        }
 
        if(!just_dragged)
        {
            const magnetic_force=5.25;
            just_dragged = Math.abs(xOffset[e.target.id]-currentX)>magnetic_force || Math.abs(yOffset[e.target.id]-currentY)>magnetic_force;
        }
        if(just_dragged)
        { 
            xOffset[e.target.id] = currentX;
            yOffset[e.target.id] = currentY;

            setTranslate(currentX, currentY, dragItem);
        }
      }
    }

    function setTranslate(xPos, yPos, el) {
     //   console.log('translate: x'+xPos+' y'+yPos+ 'el=' +el.id);  
      el.style.setProperty('--tx', xPos + 'px');
      el.style.setProperty('--ty', yPos + 'px');
    }

//---- end custom key ----

function loadTheme() {
    var dark_theme_selected = load_setting('dark_switch', true);;
    get_parameter_link();
    if(call_param_dark!=null)
    {
        dark_theme_selected= call_param_dark;
    }
    dark_switch.checked = dark_theme_selected;
    dark_theme_selected ? document.body.setAttribute('data-theme', 'dark') :
        document.body.removeAttribute('data-theme');
}

function setTheme() {
  if (dark_switch.checked) {
    document.body.setAttribute('data-theme', 'dark');
    save_setting('dark_switch', true);
  } else {
    document.body.removeAttribute('data-theme');
    save_setting('dark_switch', false);
  }
}
  
PAL_VIC=true;
function scaleVMCanvas() {
        var src_width=428 -2*33;// PAL=362
        var src_height=276 /*NTSC +40*/+(PAL_VIC?-6:4);// PAL=240
        var src_ratio = src_width/src_height; //1.6  kehrwert=0.625
        var inv_src_ratio = src_height/src_width;
        var wratio = window.innerWidth / window.innerHeight;

        var topPos=0;
        if(wratio < src_ratio)
        {
            var reducedHeight=window.innerWidth*inv_src_ratio;
            //alles was kleiner 1.6
            $("#canvas").css("width", "100%");
            $("#canvas").css("height", Math.round(reducedHeight)+'px');
            
            if($("#virtual_keyboard").is(":hidden"))
            {   //center vertical, if virtual keyboard and navbar not present
                topPos=Math.round((window.innerHeight-reducedHeight)/2);
            }
            else
            {//virtual keyboard is present
                var keyb_height= $("#virtual_keyboard").innerHeight();          
                //positioning directly stacked onto keyboard          
                topPos=Math.round(window.innerHeight-reducedHeight-keyb_height);
            }
            if(topPos<0)
            {
                topPos=0;
            }
        }
        else
        {
            //everything greater than 1.6
            if(use_wide_screen)
            {
                $("#canvas").css("width", "100%"); 
            }
            else
            {
                 $("#canvas").css("width", Math.round((window.innerHeight*src_ratio)) +'px');
            }
            $("#canvas").css("height", "100%"); 
        }

        $("#canvas").css("top", topPos + 'px');   

        //put a transparent div on top of everything for scrolling


    };



    function register_v_joystick()
    {
        if(v_joystick!=null)
            return;
        v_joystick	= new VirtualJoystick({
            container	: document.getElementById('div_canvas'),
            mouseSupport	: true,
            strokeStyle	: 'white',
            stickRadius	: 118,
            limitStickTravel: true,
            stationaryBase: stationaryBase
        });
        v_joystick.addEventListener('touchStartValidation', function(event){
            var touches = event.changedTouches;
            var touch =null;
            if(touches !== undefined)
                touch= touches[0];
            else
                touch = event;//mouse emulation    
            const is_left_half = touch.pageX < window.innerWidth / 2;
            return left_handed ? !is_left_half : is_left_half;
        });
       
        // one on the right of the screen
        v_fire	= new VirtualJoystick({
            container	: document.getElementById('div_canvas'),
            strokeStyle	: 'red',
            limitStickTravel: true,
            stickRadius	: 0,
            mouseSupport	: true		
        });
        v_fire.addEventListener('touchStartValidation', function(event){
            var touches = event.changedTouches;
            var touch =null;
            if(touches !== undefined)
                touch= touches[0];
            else
                touch = event;//mouse emulation    
            const is_right_half = touch.pageX >= window.innerWidth / 2;
            return left_handed ? !is_right_half : is_right_half;
        });
    }

    function unregister_v_joystick()
    {   
        if(v_joystick != null)
        {
            v_joystick.destroy();
            v_joystick=null;
        }
        if(v_fire != null)
        {
            v_fire.destroy();
            v_fire=null;
        }
    }


    function is_running()
    {
        return running;
        //return $('#button_run').attr('disabled')=='disabled';
    }
        
    



function emit_string(keys_to_emit_array, type_first_key_time=200, release_delay_in_ms=50)
{  
    // Set the initial delay for the first key (in frames)
    var delay = type_first_key_time / 50;
    var release_delay = release_delay_in_ms / 50;
    if(release_delay<1)
    {
        release_delay = 1;
    }
    for(the_key of keys_to_emit_array)
    {
        console.log(the_key);
        var c64code = translateKey2(the_key, the_key/*.toLowerCase()*/);
        if(c64code !== undefined)
        {
            if(c64code.modifier != null)
            {
                wasm_schedule_key(c64code.modifier[0], c64code.modifier[1], 1, delay);
                delay=0;
            }
            wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 1, delay);

            delay=release_delay;
            if(c64code.modifier != null)
            {
                wasm_schedule_key(c64code.modifier[0], c64code.modifier[1], 0, delay);
                delay=0;
            }
            wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 0, delay);
            delay=1;
        }
    }
}
function emit_key(the_key, type_first_key_time=200, release_delay_in_ms=50)
{  
    // Set the initial delay for the first key (in frames)
    var delay = type_first_key_time / 50;
    var release_delay = delay + release_delay_in_ms / 50;
    if(release_delay<1)
    {
        release_delay = 1;
    }
    console.log(the_key);
    var c64code = translateKey2(the_key, the_key/*.toLowerCase()*/);
    if(c64code !== undefined)
    {
        if(c64code.modifier != null)
        {
            wasm_schedule_key(c64code.modifier[0], c64code.modifier[1], 1, delay);
        }
        wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 1, delay);

        if(c64code.modifier != null)
        {
            wasm_schedule_key(c64code.modifier[0], c64code.modifier[1], 0, release_delay);
        }
        wasm_schedule_key(c64code.raw_key[0], c64code.raw_key[1], 0, release_delay);
    }
}

//iPadOS27 bug: after closing a modal whose text input had the soft keyboard open,
//safari blurs the top area. a full screen fixed layer containing a tiny (invisible)
//child prevents this. it must be inserted at runtime, when it is already present in
//the static html, the status bar gets rendered dark gray instead of black.
//has to be applied after the page is fully loaded 100ms. Otherwise the background-color of the top bar stays gray.
function iPadOS27TopBlurBugfix()
{
    const iPadOS27BugfixID='ipados27_top_blur_bugfix';
    if(document.getElementById(iPadOS27BugfixID)) return;
    let anchor = document.createElement('div');
    anchor.id = iPadOS27BugfixID;
    anchor.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:9999999';
    let child = document.createElement('div');
    child.style.cssText = 'position:absolute;right:0;bottom:0;width:1px;height:1px;background:transparent;opacity:0.0';
    anchor.appendChild(child);
    document.body.appendChild(anchor);
}

function hide_all_tooltips()
{
    //close all open tooltips
    $('[data-toggle="tooltip"]').tooltip('hide');
}
    
add_pencil_support = (element) => {
    let isPointerDown = false;
    let pointerId = null;

    element.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'pen') {
            isPointerDown = true;
            pointerId = event.pointerId;
        }
    });

    element.addEventListener('pointerup', (event) => {
        if (isPointerDown && event.pointerId === pointerId) {
            isPointerDown = false;
            pointerId = null;

            const clickEvent = new MouseEvent('click', {
                bubbles: true,
                cancelable: true,
            });

            element.focus();
            element.dispatchEvent(clickEvent);      
        }
    });

    element.addEventListener('pointercancel', (event) => {
        if (event.pointerType === 'pen') {
            isPointerDown = false;
            pointerId = null;
        }
    });
}


function copy_to_clipboard(element) {
    var textToCopy = element.innerText;
    navigator.clipboard.writeText(textToCopy).then(function() {
        alert(`copied to clipboard: ${textToCopy}`);
    }, function(err) {
        console.error(err);
    });
}