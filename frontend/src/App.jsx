import { useState } from 'react'

import { EditRoomModal } from './components/common/editRoomModal'
import { CreateRoomModal } from './components/common/createRoomModal'
import { RuleModal } from './components/common/ruleModal'
import { JoinRoomModal } from './components/common/joinRoomModal'
import { SelectProfileModal } from './components/common/selectProfileModal'
import { DeviceSettingModal } from './components/common/deviceSettingModal'


function App() {
  const [isModalOpen, setIsModalOpen] = useState(true) // true로 변경


  return (
    <div style={{ 
      width: '100vw',
      height: '100vh',
      backgroundColor: '#fff', 
      margin: 0,
      padding: 0
    }}>

      {/* <JoinRoomModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
      /> */}

      <CreateRoomModal
      isOpen={isModalOpen}
      onClose={() => setIsModalOpen(false)}
      />

      {/* <RuleModal
      isOpen={isModalOpen}
      onClose={()=> setIsModalOpen(false)}
      />  */}

      {/* <JoinRoomModal
      isOpen={isModalOpen}
      onClose={setIsModalOpen}
      /> */}

      {/* <SelectProfileModal
      isOpen={isModalOpen}
      onClose={setIsModalOpen}
      /> */}

      {/* <DeviceSettingModal
      isOpen={isModalOpen}
      onClose={setIsModalOpen}
      /> */}
        
      
    </div>
  )
}

export default App