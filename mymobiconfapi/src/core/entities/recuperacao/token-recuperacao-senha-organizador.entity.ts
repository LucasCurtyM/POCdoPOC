import { Exclude } from 'class-transformer';
import {
    BaseEntity,
    Column,
    CreateDateColumn,
    Entity,
    JoinColumn,
    ManyToOne,
    PrimaryGeneratedColumn,
    UpdateDateColumn,
} from 'typeorm';
import { ClienteOrganizadores } from '../cliente/cliente-organizadores.entity';

@Entity('token_recuperacao_senha_organizador')
export class TokenRecuperacaoSenhaOrganizador extends BaseEntity {
    @PrimaryGeneratedColumn('uuid')
    @Exclude()
    id: string;

    @Column({ length: 5 })
    token: string;

    @Column()
    ativo: boolean;

    @Column('uuid')
    organizadorId: string;

    @Column()
    @CreateDateColumn()
    createdAt: Date;

    @Column()
    @UpdateDateColumn()
    updatedAt: Date;

    @ManyToOne(
        () => ClienteOrganizadores,
        (organizador) => organizador.id
    )
    @JoinColumn({ name: 'organizadorId' })
    organizador: ClienteOrganizadores;
}
