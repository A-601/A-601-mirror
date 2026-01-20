export default function mainbackground({children}){
    return(
        <div className="fixed inset-0 overflow-hidden bg-black">
            <div>{children}</div>
        </div>
    )
}