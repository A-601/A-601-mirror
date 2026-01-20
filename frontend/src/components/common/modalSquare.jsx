export default function ModalSquare({children}) {

    return (
        < div className="relative w-[680px] h-[520px] bg-[#0c0713e6] rounded-[32px] border border-solid border-[#ff0000] shadow-[0px_4px_20px_15px_rgba(83,7,14,0.7)] flex flex-col items-center p-[35px]">
            <div>{children}</div>
        </div>
    )
}
